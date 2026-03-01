import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ClipboardList, Timer, CheckCircle2, Download, RefreshCw } from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import type { OrderWithItems, OrderItem, OrderStatus } from '@/types/canteen';
import { toast } from 'sonner';
import { generateBillPDF } from '@/lib/billGenerator';

export default function OrdersPage() {
  const { user, role } = useAuth();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
    const channel = supabase
      .channel('my-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => fetchOrders())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  async function fetchOrders() {
    let query = supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(30);
    if (role === 'student' && user) {
      query = query.eq('user_id', user.id);
    }
    const { data: ordersData } = await query;
    if (!ordersData) { setLoading(false); return; }

    const orderIds = ordersData.map(o => o.id);
    let itemsData: any[] = [];
    if (orderIds.length > 0) {
      const { data } = await supabase.from('order_items').select('*').in('order_id', orderIds);
      itemsData = data || [];
    }

    const enriched: OrderWithItems[] = ordersData.map(o => ({
      id: o.id,
      token_number: o.token_number,
      user_id: o.user_id,
      customer_name: o.customer_name || 'Guest',
      status: o.status as OrderStatus,
      payment_method: o.payment_method as any,
      payment_status: o.payment_status as any,
      total: o.total,
      created_at: o.created_at,
      updated_at: o.updated_at,
      items: (itemsData.filter(i => i.order_id === o.id)) as OrderItem[],
    }));

    setOrders(enriched);
    setLoading(false);
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (error) toast.error('Failed: ' + error.message);
    else { toast.success(`Marked as ${status}`); fetchOrders(); }
  }

  async function updatePayment(orderId: string) {
    const { error } = await supabase.from('orders').update({ payment_status: 'paid' } as any).eq('id', orderId);
    if (error) toast.error('Failed: ' + error.message);
    else { toast.success('Marked as paid'); fetchOrders(); }
  }

  const canManage = role === 'admin' || role === 'staff';
  const activeOrders = orders.filter(o => o.status !== 'completed');
  const pastOrders = orders.filter(o => o.status === 'completed');

  return (
    <AppLayout>
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList size={22} className="text-primary" />
            <h1 className="text-xl font-bold text-foreground">
              {canManage ? 'All Orders' : 'My Orders'}
            </h1>
          </div>
          <button onClick={fetchOrders} className="text-muted-foreground hover:text-primary p-1.5 rounded-xl transition-colors">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div className="px-4 py-3 space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl animate-shimmer shadow-soft" />
          ))
        ) : orders.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <p className="text-5xl mb-3">📋</p>
            <p className="text-muted-foreground text-sm font-medium">No orders yet</p>
            <p className="text-muted-foreground text-xs mt-1">Place your first order from the menu!</p>
          </div>
        ) : (
          <>
            {activeOrders.length > 0 && (
              <>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Active ({activeOrders.length})</p>
                {activeOrders.map(order => (
                  <OrderCard key={order.id} order={order} canManage={canManage} onUpdateStatus={updateStatus} onUpdatePayment={updatePayment} />
                ))}
              </>
            )}

            {pastOrders.length > 0 && (
              <>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mt-4">Completed ({pastOrders.length})</p>
                {pastOrders.map(order => (
                  <OrderCard key={order.id} order={order} canManage={canManage} onUpdateStatus={updateStatus} onUpdatePayment={updatePayment} />
                ))}
              </>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}

function OrderCard({ order, canManage, onUpdateStatus, onUpdatePayment }: {
  order: OrderWithItems;
  canManage: boolean;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
  onUpdatePayment: (id: string) => void;
}) {
  function handleDownloadBill() {
    generateBillPDF({
      tokenNumber: order.token_number,
      items: [],
      rawItems: order.items.map(i => ({ item_name: i.item_name, quantity: i.quantity, price: i.price })),
      total: order.total,
      paymentMethod: order.payment_method,
      customerName: order.customer_name || 'Guest',
      specialRequirements: (order as any).special_requirements || undefined,
      orderId: order.id,
      orderDate: order.created_at,
    });
  }

  return (
    <div className={`rounded-2xl bg-card shadow-soft border border-border/40 p-4 animate-fade-in card-hover ${
      order.status === 'ready' ? 'ring-2 ring-success/30' : ''
    }`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-lg font-extrabold text-foreground">#{order.token_number}</span>
          <Badge variant={order.status as any} className="rounded-xl">{order.status}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleDownloadBill} className="text-muted-foreground hover:text-primary p-1.5 rounded-xl hover:bg-primary/5 transition-colors">
            <Download size={14} />
          </button>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Timer size={12} />
            {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>

      <div className="space-y-0.5 mb-2">
        {order.items.map(item => (
          <p key={item.id} className="text-sm text-muted-foreground">
            {item.quantity}x {item.item_name} · Rs.{item.price * item.quantity}
          </p>
        ))}
      </div>

      {(order as any).special_requirements && (
        <div className="mb-2 p-2 rounded-xl bg-accent/10 border border-accent/20">
          <p className="text-[10px] font-semibold text-accent">📝 Special Notes</p>
          <p className="text-xs text-foreground">{(order as any).special_requirements}</p>
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-border/50">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{order.customer_name} · {order.payment_method.toUpperCase()}</span>
          {canManage ? (
            <button
              onClick={() => order.payment_status === 'pending' && onUpdatePayment(order.id)}
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg transition-colors ${
                order.payment_status === 'paid'
                  ? 'bg-success/10 text-success cursor-default'
                  : 'bg-warning/10 text-warning hover:bg-warning/20 cursor-pointer'
              }`}
            >
              {order.payment_status === 'paid' ? '✓ Paid' : '⏳ Mark Paid'}
            </button>
          ) : (
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg ${
              order.payment_status === 'paid' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
            }`}>
              {order.payment_status === 'paid' ? '✓ Paid' : '⏳ Pending'}
            </span>
          )}
        </div>
        <span className="font-extrabold text-foreground">Rs.{order.total}</span>
      </div>

      {canManage && order.status !== 'completed' && (
        <div className="flex gap-2 mt-3">
          {order.status === 'preparing' && (
            <Button variant="success" size="sm" className="flex-1 rounded-2xl" onClick={() => onUpdateStatus(order.id, 'ready')}>
              <CheckCircle2 size={14} /> Mark Ready
            </Button>
          )}
          {order.status === 'ready' && (
            <Button variant="secondary" size="sm" className="flex-1 rounded-2xl" onClick={() => onUpdateStatus(order.id, 'completed')}>
              ✅ Complete
            </Button>
          )}
        </div>
      )}

      {order.status === 'ready' && !canManage && (
        <div className="mt-2 text-center text-sm font-bold text-success animate-pulse">
          🔔 Your order is ready! Please collect it.
        </div>
      )}
    </div>
  );
}
