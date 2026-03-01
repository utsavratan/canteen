import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChefHat, CheckCircle2, Timer, Download, RefreshCw } from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import type { OrderWithItems, OrderStatus, OrderItem } from '@/types/canteen';
import { toast } from 'sonner';
import { generateBillPDF } from '@/lib/billGenerator';

type FilterTab = 'active' | 'completed';

export default function KitchenView() {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [filter, setFilter] = useState<FilterTab>('active');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
    const channel = supabase
      .channel('kitchen-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => fetchOrders())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  async function fetchOrders() {
    const { data: ordersData } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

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
      special_requirements: (o as any).special_requirements,
      items: (itemsData.filter(i => i.order_id === o.id)) as OrderItem[],
    }));

    setOrders(enriched);
    setLoading(false);
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (error) {
      toast.error('Failed to update: ' + error.message);
    } else {
      toast.success(`Order marked as ${status}`);
      fetchOrders();
    }
  }

  async function updatePayment(orderId: string) {
    const { error } = await supabase.from('orders').update({ payment_status: 'paid' } as any).eq('id', orderId);
    if (error) toast.error('Failed: ' + error.message);
    else { toast.success('Payment marked as paid'); fetchOrders(); }
  }

  function handleDownloadBill(order: OrderWithItems) {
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

  const filtered = orders.filter(o =>
    filter === 'active' ? o.status !== 'completed' : o.status === 'completed'
  );

  const timeAgo = (dateStr: string) => {
    const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    return `${Math.floor(mins / 60)}h ago`;
  };

  return (
    <AppLayout>
      <div className="sticky top-0 z-40 glass-surface px-4 pt-4 pb-3 border-b border-border/50">
        <div className="flex items-center gap-2 mb-3">
          <ChefHat size={22} className="text-primary" />
          <h1 className="text-xl font-bold text-foreground">Kitchen</h1>
          <Badge variant="info" className="ml-auto rounded-xl">
            {orders.filter(o => o.status !== 'completed').length} active
          </Badge>
          <button onClick={fetchOrders} className="text-muted-foreground hover:text-primary p-1.5 rounded-xl transition-colors">
            <RefreshCw size={16} />
          </button>
        </div>
        <div className="flex gap-2">
          {(['active', 'completed'] as FilterTab[]).map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`flex-1 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-300 ${
                filter === tab
                  ? 'gradient-primary text-primary-foreground shadow-soft'
                  : 'bg-card text-muted-foreground border border-border/60 hover:shadow-soft'
              }`}
            >
              {tab === 'active' ? '🔥 Active' : '✅ Completed'}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-36 rounded-2xl animate-shimmer shadow-soft" />
          ))
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <p className="text-5xl mb-3">{filter === 'active' ? '🎉' : '📋'}</p>
            <p className="text-muted-foreground text-sm font-medium">
              {filter === 'active' ? 'No active orders' : 'No completed orders yet'}
            </p>
          </div>
        ) : (
          filtered.map(order => (
            <div
              key={order.id}
              className={`rounded-2xl bg-card shadow-soft border border-border/40 p-4 animate-fade-in card-hover ${
                order.status === 'ready' ? 'ring-2 ring-success/30' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-extrabold text-foreground">#{order.token_number}</span>
                  <Badge variant={order.status as any} className="rounded-xl">{order.status}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleDownloadBill(order)} className="text-muted-foreground hover:text-primary p-1.5 rounded-xl hover:bg-primary/5 transition-colors">
                    <Download size={14} />
                  </button>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Timer size={12} />
                    {timeAgo(order.created_at)}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 mb-3">
                {order.items.map(item => (
                  <div key={item.id} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">
                      <span className="font-bold">{item.quantity}x</span> {item.item_name}
                    </span>
                    <span className="text-muted-foreground">Rs.{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>

              {(order as any).special_requirements && (
                <div className="mb-3 p-2.5 rounded-xl bg-accent/10 border border-accent/20">
                  <p className="text-[10px] font-semibold text-accent mb-0.5">📝 Special Notes</p>
                  <p className="text-xs text-foreground">{(order as any).special_requirements}</p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-border/50">
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span>{order.customer_name}</span>
                  <span>·</span>
                  <span>{order.payment_method.toUpperCase()}</span>
                  <span>·</span>
                  <button
                    onClick={() => order.payment_status === 'pending' && updatePayment(order.id)}
                    className={`font-semibold transition-colors ${
                      order.payment_status === 'paid'
                        ? 'text-success cursor-default'
                        : 'text-warning underline hover:text-foreground cursor-pointer'
                    }`}
                  >
                    {order.payment_status === 'paid' ? '✓ Paid' : '⏳ Mark Paid'}
                  </button>
                </div>
                <span className="font-extrabold text-foreground">Rs.{order.total}</span>
              </div>

              {order.status !== 'completed' && (
                <div className="flex gap-2 mt-3">
                  {order.status === 'preparing' && (
                    <Button
                      variant="success"
                      size="lg"
                      className="flex-1 rounded-2xl shadow-soft"
                      onClick={() => updateStatus(order.id, 'ready')}
                    >
                      <CheckCircle2 size={16} /> Mark Ready
                    </Button>
                  )}
                  {order.status === 'ready' && (
                    <Button
                      variant="secondary"
                      size="lg"
                      className="flex-1 rounded-2xl shadow-soft"
                      onClick={() => updateStatus(order.id, 'completed')}
                    >
                      ✅ Complete Order
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </AppLayout>
  );
}
