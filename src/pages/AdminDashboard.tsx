import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  BarChart3, TrendingUp, ShoppingCart, DollarSign,
  Clock, CheckCircle2, Download, Users, AlertTriangle,
  ArrowUpRight, Wallet,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import type { MenuItem, OrderStatus, OrderItem } from '@/types/canteen';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { toast } from 'sonner';
import { generateBillPDF } from '@/lib/billGenerator';

interface EnrichedOrder {
  id: string;
  token_number: number;
  customer_name: string | null;
  status: OrderStatus;
  payment_method: string;
  payment_status: string;
  total: number;
  created_at: string;
  special_requirements: string | null;
  items: OrderItem[];
}

export default function AdminDashboard() {
  const [orders, setOrders] = useState<EnrichedOrder[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
    const channel = supabase
      .channel('admin-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  async function load() {
    const [ordersRes, menuRes] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('menu_items').select('*'),
    ]);

    const ordersData = ordersRes.data || [];
    const orderIds = ordersData.map(o => o.id);

    let itemsData: any[] = [];
    if (orderIds.length > 0) {
      const { data } = await supabase.from('order_items').select('*').in('order_id', orderIds);
      itemsData = data || [];
    }

    const enriched: EnrichedOrder[] = ordersData.map(o => ({
      id: o.id,
      token_number: o.token_number,
      customer_name: o.customer_name,
      status: o.status as OrderStatus,
      payment_method: o.payment_method,
      payment_status: o.payment_status,
      total: o.total,
      created_at: o.created_at,
      special_requirements: o.special_requirements,
      items: itemsData.filter(i => i.order_id === o.id) as OrderItem[],
    }));

    setOrders(enriched);
    if (menuRes.data) setMenuItems(menuRes.data as unknown as MenuItem[]);
    setLoading(false);
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (error) {
      toast.error('Failed to update: ' + error.message);
    } else {
      toast.success(`Order marked as ${status}`);
      load();
    }
  }

  async function updatePayment(orderId: string) {
    const { error } = await supabase.from('orders').update({ payment_status: 'paid' } as any).eq('id', orderId);
    if (error) {
      toast.error('Failed: ' + error.message);
    } else {
      toast.success('Marked as paid');
      load();
    }
  }

  function handleDownloadBill(order: EnrichedOrder) {
    generateBillPDF({
      tokenNumber: order.token_number,
      items: [],
      rawItems: order.items.map(i => ({ item_name: i.item_name, quantity: i.quantity, price: i.price })),
      total: order.total,
      paymentMethod: order.payment_method as any,
      customerName: order.customer_name || 'Guest',
      specialRequirements: order.special_requirements || undefined,
      orderId: order.id,
      orderDate: order.created_at,
    });
  }

  const today = new Date().toDateString();
  const todayOrders = orders.filter(o => new Date(o.created_at).toDateString() === today);
  const todayRevenue = todayOrders.reduce((s, o) => s + Number(o.total), 0);
  const paidAmount = todayOrders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total), 0);
  const pendingAmount = todayOrders.filter(o => o.payment_status === 'pending').reduce((s, o) => s + Number(o.total), 0);
  const activeOrders = orders.filter(o => o.status !== 'completed').length;
  const completedToday = todayOrders.filter(o => o.status === 'completed').length;
  const lowStockItems = menuItems.filter(m => m.stock <= m.low_stock_threshold && m.available);
  const avgOrderValue = todayOrders.length > 0 ? Math.round(todayRevenue / todayOrders.length) : 0;

  const hourlyData = Array.from({ length: 14 }, (_, i) => {
    const hour = i + 7;
    const count = todayOrders.filter(o => new Date(o.created_at).getHours() === hour).length;
    const revenue = todayOrders.filter(o => new Date(o.created_at).getHours() === hour).reduce((s, o) => s + Number(o.total), 0);
    return { hour: `${hour > 12 ? hour - 12 : hour}${hour >= 12 ? 'pm' : 'am'}`, orders: count, revenue };
  });

  const topItems = (() => {
    const map: Record<string, { name: string; qty: number; revenue: number }> = {};
    todayOrders.forEach(o => o.items.forEach(i => {
      if (!map[i.item_name]) map[i.item_name] = { name: i.item_name, qty: 0, revenue: 0 };
      map[i.item_name].qty += i.quantity;
      map[i.item_name].revenue += i.price * i.quantity;
    }));
    return Object.values(map).sort((a, b) => b.qty - a.qty).slice(0, 5);
  })();

  const stats = [
    { label: "Today's Orders", value: todayOrders.length, icon: <ShoppingCart size={18} />, color: 'gradient-primary' },
    { label: "Revenue", value: `Rs.${todayRevenue}`, icon: <DollarSign size={18} />, color: 'gradient-success' },
    { label: "Active Now", value: activeOrders, icon: <Clock size={18} />, color: 'gradient-warning' },
    { label: "Completed", value: completedToday, icon: <CheckCircle2 size={18} />, color: 'gradient-accent' },
    { label: "Avg Order", value: `Rs.${avgOrderValue}`, icon: <TrendingUp size={18} />, color: 'gradient-primary' },
    { label: "Pending Rs.", value: `Rs.${pendingAmount}`, icon: <Wallet size={18} />, color: 'gradient-warning' },
  ];

  return (
    <AppLayout>
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <BarChart3 size={22} className="text-primary" />
            <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
          </div>
          <Badge variant="info" className="rounded-xl text-[10px]">
            {activeOrders} active
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="px-4 py-3 space-y-4">
        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5">
          {stats.map((stat, i) => (
            <div key={i} className="rounded-2xl bg-card shadow-soft border border-border/40 p-3 animate-fade-in card-hover" style={{ animationDelay: `${i * 60}ms` }}>
              <div className={`w-9 h-9 rounded-xl ${stat.color} flex items-center justify-center text-primary-foreground mb-2 shadow-soft`}>
                {stat.icon}
              </div>
              <p className="text-lg font-extrabold text-foreground leading-tight">{loading ? '—' : stat.value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Revenue Breakdown */}
        <div className="rounded-2xl bg-card shadow-soft border border-border/40 p-4 animate-fade-in">
          <h3 className="font-bold text-sm text-foreground mb-3 flex items-center gap-1.5">
            <DollarSign size={16} className="text-success" /> Revenue Breakdown
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-success/5 border border-success/20 p-3">
              <p className="text-[10px] text-muted-foreground">Collected</p>
              <p className="text-lg font-extrabold text-success">Rs.{paidAmount}</p>
            </div>
            <div className="rounded-xl bg-warning/5 border border-warning/20 p-3">
              <p className="text-[10px] text-muted-foreground">Pending</p>
              <p className="text-lg font-extrabold text-warning">Rs.{pendingAmount}</p>
            </div>
          </div>
        </div>

        {/* Orders by Hour Chart */}
        <div className="rounded-2xl bg-card shadow-soft border border-border/40 p-4 animate-fade-in">
          <h3 className="font-bold text-sm text-foreground mb-3">📊 Orders by Hour</h3>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData}>
                <XAxis dataKey="hour" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9 }} tickLine={false} axisLine={false} width={20} />
                <Tooltip formatter={(v: number) => [v, 'Orders']} />
                <Bar dataKey="orders" radius={[6, 6, 0, 0]}>
                  {hourlyData.map((_, i) => (
                    <Cell key={i} fill={`hsl(215, 85%, ${55 + (i % 3) * 8}%)`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Items */}
        {topItems.length > 0 && (
          <div className="rounded-2xl bg-card shadow-soft border border-border/40 p-4 animate-fade-in">
            <h3 className="font-bold text-sm text-foreground mb-3">🔥 Top Selling Items</h3>
            <div className="space-y-2">
              {topItems.map((item, i) => (
                <div key={item.name} className="flex items-center justify-between text-sm p-2 rounded-xl bg-secondary/30">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg gradient-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">{i + 1}</span>
                    <span className="text-foreground font-medium">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-muted-foreground">{item.qty} sold</span>
                    <span className="font-bold text-foreground">Rs.{item.revenue}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Low Stock Alert */}
        {lowStockItems.length > 0 && (
          <div className="rounded-2xl bg-destructive/5 border border-destructive/20 p-4 animate-fade-in">
            <h3 className="font-bold text-sm text-destructive mb-2 flex items-center gap-1.5">
              <AlertTriangle size={14} /> Low Stock Alert
            </h3>
            <div className="space-y-1.5">
              {lowStockItems.map(item => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <span className="text-foreground">{item.name}</span>
                  <Badge variant="destructive" className="text-[10px] rounded-lg">{item.stock} left</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Orders */}
        <div className="rounded-2xl bg-card shadow-soft border border-border/40 p-4 animate-fade-in">
          <h3 className="font-bold text-sm text-foreground mb-3 flex items-center gap-1.5">
            📋 Recent Orders
            <Badge variant="info" className="text-[9px] rounded-lg ml-auto">{todayOrders.length} today</Badge>
          </h3>
          {todayOrders.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No orders today yet</p>
          ) : (
            <div className="space-y-2.5">
              {todayOrders.slice(0, 15).map(order => (
                <div key={order.id} className={`p-3 rounded-2xl bg-secondary/30 border border-border/30 animate-fade-in ${
                  order.status === 'ready' ? 'ring-2 ring-success/30' : ''
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm">#{order.token_number}</span>
                      <Badge variant={order.status as any} className="text-[10px] rounded-lg">{order.status}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleDownloadBill(order)} className="text-muted-foreground hover:text-primary p-1 rounded-lg hover:bg-primary/5 transition-colors">
                        <Download size={12} />
                      </button>
                      <p className="font-bold text-sm text-foreground">Rs.{order.total}</p>
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="space-y-0.5 mb-2">
                    {order.items.map(item => (
                      <p key={item.id} className="text-[11px] text-muted-foreground">
                        {item.quantity}x {item.item_name} - Rs.{item.price * item.quantity}
                      </p>
                    ))}
                  </div>

                  {order.special_requirements && (
                    <div className="mb-2 p-2 rounded-xl bg-accent/10 border border-accent/20">
                      <p className="text-[10px] text-accent font-semibold">📝 {order.special_requirements}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground">{order.customer_name} · {order.payment_method.toUpperCase()}</span>
                      <button
                        onClick={() => order.payment_status === 'pending' && updatePayment(order.id)}
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg transition-colors ${
                          order.payment_status === 'paid'
                            ? 'bg-success/10 text-success cursor-default'
                            : 'bg-warning/10 text-warning hover:bg-warning/20 cursor-pointer'
                        }`}
                      >
                        {order.payment_status === 'paid' ? '✓ Paid' : '⏳ Mark Paid'}
                      </button>
                    </div>
                    {order.status !== 'completed' && (
                      <div className="flex gap-1.5">
                        {order.status === 'preparing' && (
                          <Button size="sm" variant="success" className="h-7 text-[10px] rounded-xl" onClick={() => updateStatus(order.id, 'ready')}>
                            <CheckCircle2 size={12} /> Ready
                          </Button>
                        )}
                        {order.status === 'ready' && (
                          <Button size="sm" variant="secondary" className="h-7 text-[10px] rounded-xl" onClick={() => updateStatus(order.id, 'completed')}>
                            ✅ Done
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
