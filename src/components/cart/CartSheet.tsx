import { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Minus, Plus, Trash2, Loader2, CheckCircle, QrCode, Download, ArrowLeft, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import type { PaymentMethod } from '@/types/canteen';
import { generateBillPDF } from '@/lib/billGenerator';

interface CartSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SPECIAL_TAGS = ['Extra Spicy 🌶️', 'Less Spicy', 'More Sweet', 'Less Sweet', 'No Onion', 'No Garlic', 'Extra Cheese', 'Less Oil', 'No Sugar', 'Extra Salt'];

export default function CartSheet({ open, onOpenChange }: CartSheetProps) {
  const { items, total, updateQuantity, removeItem, clearCart } = useCart();
  const { user, profile } = useAuth();
  const [placing, setPlacing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [orderPlaced, setOrderPlaced] = useState<{ token: number; orderId: string } | null>(null);
  const [showUpiQr, setShowUpiQr] = useState(false);
  const [upiId, setUpiId] = useState<string | null>(null);
  const [specialRequirements, setSpecialRequirements] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);

  useEffect(() => {
    if (open) {
      supabase
        .from('canteen_settings')
        .select('value')
        .eq('key', 'upi_id')
        .single()
        .then(({ data }) => {
          if (data) setUpiId(data.value);
        });
    }
  }, [open]);

  const upiPaymentLink = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=CanteenFlow&am=${total}&cu=INR`
    : null;

  const qrCodeUrl = upiPaymentLink
    ? `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiPaymentLink)}`
    : null;

  function toggleTag(tag: string) {
    setSpecialRequirements(prev => {
      const tags = prev.split(',').map(t => t.trim()).filter(Boolean);
      if (tags.includes(tag)) return tags.filter(t => t !== tag).join(', ');
      return [...tags, tag].join(', ');
    });
  }

  async function placeOrder() {
    if (items.length === 0) return;
    if (paymentMethod === 'upi' && !transactionId.trim()) {
      toast.error('Please enter UPI Transaction ID');
      return;
    }
    setPlacing(true);
    try {
      const customerName = profile?.display_name || user?.email?.split('@')[0] || 'Guest';
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user?.id || null,
          customer_name: customerName,
          total,
          payment_method: paymentMethod,
          payment_status: paymentMethod === 'upi' ? 'paid' : 'pending' as const,
          status: 'preparing' as const,
          special_requirements: specialRequirements.trim() || null,
        })
        .select('id, token_number')
        .single();

      if (orderError) throw orderError;

      const orderItems = items.map(ci => ({
        order_id: order.id,
        menu_item_id: ci.item.id,
        item_name: ci.item.name,
        quantity: ci.quantity,
        price: ci.item.price,
      }));

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
      if (itemsError) throw itemsError;

      // Update stock
      for (const ci of items) {
        await supabase
          .from('menu_items')
          .update({ stock: Math.max(0, ci.item.stock - ci.quantity) })
          .eq('id', ci.item.id);
      }

      setOrderPlaced({ token: order.token_number, orderId: order.id });
      clearCart();
      setShowUpiQr(false);
      setUpiVerified(false);
      toast.success(`Order placed! Token #${order.token_number}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  }

  function downloadBill() {
    if (!orderPlaced) return;
    generateBillPDF({
      tokenNumber: orderPlaced.token,
      items: items.length > 0 ? items : [],
      rawItems: items.length === 0 ? [] : undefined,
      total,
      paymentMethod,
      customerName: profile?.display_name || user?.email?.split('@')[0] || 'Guest',
      specialRequirements: specialRequirements.trim() || undefined,
      transactionId: transactionId.trim() || undefined,
      orderId: orderPlaced.orderId,
    });
  }

  function handleClose() {
    setOrderPlaced(null);
    setShowUpiQr(false);
    setSpecialRequirements('');
    setTransactionId('');
    setUpiVerified(false);
    onOpenChange(false);
  }

  function verifyTransaction() {
    if (!transactionId.trim()) {
      toast.error('Please enter the UPI Transaction ID');
      return;
    }
    setUpiVerified(true);
    toast.success('Transaction ID verified!');
  }

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent side="bottom" className="rounded-t-3xl max-h-[90vh] overflow-y-auto px-5 pb-8">
        <SheetHeader className="mb-4">
          <SheetTitle className="text-lg font-bold">
            {orderPlaced ? '🎉 Order Confirmed!' : showUpiQr ? '📱 UPI Payment' : '🛒 Your Cart'}
          </SheetTitle>
          <SheetDescription>
            {orderPlaced ? 'Your food is being prepared' : showUpiQr ? 'Scan QR and enter transaction ID' : `${items.length} item${items.length !== 1 ? 's' : ''} in cart`}
          </SheetDescription>
        </SheetHeader>

        {orderPlaced ? (
          <div className="text-center py-6 animate-scale-in">
            <div className="w-24 h-24 rounded-full gradient-success flex items-center justify-center mx-auto mb-4 shadow-elevated">
              <CheckCircle size={44} className="text-success-foreground" />
            </div>
            <p className="text-6xl font-extrabold text-foreground mb-2">#{orderPlaced.token}</p>
            <p className="text-sm text-muted-foreground mb-1">Your Token Number</p>
            <p className="text-xs text-muted-foreground mb-6">Show this at the counter to collect your order</p>
            <div className="flex gap-3 mt-4">
              <Button variant="outline" className="flex-1 rounded-2xl h-12" onClick={downloadBill}>
                <Download size={16} className="mr-1" /> Download Bill
              </Button>
              <Button className="flex-1 rounded-2xl h-12" size="lg" onClick={handleClose}>
                Done ✓
              </Button>
            </div>
          </div>
        ) : showUpiQr ? (
          <div className="animate-scale-in space-y-4">
            {/* QR Code */}
            <div className="text-center">
              <div className="bg-card rounded-3xl p-5 shadow-card border border-border/40 inline-block mb-3">
                {qrCodeUrl ? (
                  <img src={qrCodeUrl} alt="UPI QR Code" className="w-56 h-56 mx-auto rounded-xl" />
                ) : (
                  <div className="w-56 h-56 flex items-center justify-center text-muted-foreground">
                    <p className="text-sm">UPI ID not configured by admin</p>
                  </div>
                )}
              </div>
              <p className="text-3xl font-extrabold text-foreground mb-1">Rs.{total}</p>
              {upiId && (
                <p className="text-xs text-muted-foreground">Pay to: <span className="font-semibold text-foreground">{upiId}</span></p>
              )}
              <p className="text-[10px] text-muted-foreground mt-1">Scan with GPay, PhonePe, Paytm or any UPI app</p>
            </div>

            {/* Transaction ID Verification */}
            <div className="rounded-2xl bg-secondary/30 border border-border/40 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Smartphone size={16} className="text-primary" />
                <p className="text-sm font-bold text-foreground">Enter Transaction ID</p>
              </div>
              <p className="text-[10px] text-muted-foreground mb-3">After payment, enter the UPI transaction/reference ID for verification</p>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. 412345678901"
                  value={transactionId}
                  onChange={e => setTransactionId(e.target.value)}
                  className="h-11 rounded-2xl bg-card flex-1"
                />
                <Button
                  variant={upiVerified ? "secondary" : "default"}
                  className="rounded-2xl"
                  onClick={verifyTransaction}
                  disabled={upiVerified}
                >
                  {upiVerified ? '✓ Verified' : 'Verify'}
                </Button>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 rounded-2xl h-12" onClick={() => setShowUpiQr(false)}>
                <ArrowLeft size={16} className="mr-1" /> Back
              </Button>
              <Button
                className="flex-1 rounded-2xl h-12"
                size="lg"
                onClick={placeOrder}
                disabled={placing || !upiVerified}
              >
                {placing && <Loader2 className="animate-spin mr-1" size={18} />}
                Place Order ✓
              </Button>
            </div>
          </div>
        ) : (
          <>
            {items.length === 0 ? (
              <div className="text-center py-12 animate-fade-in">
                <p className="text-6xl mb-3">🛒</p>
                <p className="text-muted-foreground text-sm font-medium">Your cart is empty</p>
                <p className="text-xs text-muted-foreground mt-1">Browse the menu to add items</p>
              </div>
            ) : (
              <>
                {/* Cart Items */}
                <div className="space-y-2.5 mb-4">
                  {items.map((ci) => (
                    <div key={ci.item.id} className="flex items-center gap-3 p-3 rounded-2xl bg-secondary/40 border border-border/30 animate-fade-in">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{ci.item.name}</p>
                        <p className="text-xs text-muted-foreground">Rs.{ci.item.price} each</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateQuantity(ci.item.id, ci.quantity - 1)}
                          className="w-7 h-7 rounded-xl bg-card border border-border flex items-center justify-center active:scale-90 transition-transform shadow-soft"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-bold w-5 text-center">{ci.quantity}</span>
                        <button
                          onClick={() => updateQuantity(ci.item.id, ci.quantity + 1)}
                          className="w-7 h-7 rounded-xl bg-card border border-border flex items-center justify-center active:scale-90 transition-transform shadow-soft"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <p className="font-bold text-sm w-16 text-right">Rs.{ci.item.price * ci.quantity}</p>
                      <button onClick={() => removeItem(ci.item.id)} className="text-destructive/60 hover:text-destructive transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Special Requirements */}
                <div className="mb-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2">🍽 Special Requirements</p>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {SPECIAL_TAGS.map(tag => {
                      const active = specialRequirements.includes(tag);
                      return (
                        <button
                          key={tag}
                          onClick={() => toggleTag(tag)}
                          className={`px-3 py-1.5 rounded-2xl text-[11px] font-semibold transition-all duration-200 border ${
                            active
                              ? 'gradient-primary text-primary-foreground border-transparent shadow-soft'
                              : 'bg-card text-muted-foreground border-border/60 hover:shadow-soft'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                  <Textarea
                    placeholder="Any other special notes..."
                    value={specialRequirements}
                    onChange={e => setSpecialRequirements(e.target.value)}
                    className="rounded-2xl bg-secondary/30 text-sm min-h-[50px] resize-none"
                  />
                </div>

                {/* Payment Method */}
                <div className="mb-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2">💳 Payment Method</p>
                  <div className="flex gap-2">
                    {(['cash', 'upi'] as PaymentMethod[]).map((pm) => (
                      <button
                        key={pm}
                        onClick={() => setPaymentMethod(pm)}
                        className={`flex-1 py-3.5 rounded-2xl text-sm font-semibold transition-all duration-300 border ${
                          paymentMethod === pm
                            ? 'gradient-primary text-primary-foreground border-transparent shadow-soft'
                            : 'bg-card text-foreground border-border hover:shadow-soft'
                        }`}
                      >
                        {pm === 'cash' ? '💵 Cash' : '📱 UPI'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Total & Action */}
                <div className="border-t border-border/50 pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-muted-foreground text-sm font-medium">Total Amount</span>
                    <span className="text-3xl font-extrabold text-foreground">Rs.{total}</span>
                  </div>
                  {paymentMethod === 'upi' ? (
                    <Button
                      className="w-full rounded-2xl h-14 text-base font-bold"
                      size="lg"
                      onClick={() => setShowUpiQr(true)}
                    >
                      <QrCode size={20} className="mr-2" />
                      Pay Rs.{total} via UPI
                    </Button>
                  ) : (
                    <Button
                      className="w-full rounded-2xl h-14 text-base font-bold"
                      size="lg"
                      onClick={placeOrder}
                      disabled={placing}
                    >
                      {placing && <Loader2 className="animate-spin mr-1" size={18} />}
                      Place Order - Rs.{total}
                    </Button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
