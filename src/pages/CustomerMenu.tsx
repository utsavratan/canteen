import { useState, useEffect } from 'react';
import { Search, Plus, Minus, ShoppingCart, Sparkles, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCart } from '@/hooks/useCart';
import { supabase } from '@/integrations/supabase/client';
import type { MenuItem, FoodCategory } from '@/types/canteen';
import { CATEGORY_LABELS } from '@/types/canteen';
import CartSheet from '@/components/cart/CartSheet';
import AppLayout from '@/components/layout/AppLayout';

const categories: (FoodCategory | 'all')[] = ['all', 'breakfast', 'lunch', 'snacks', 'drinks'];

export default function CustomerMenu() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FoodCategory | 'all'>('all');
  const [cartOpen, setCartOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { addItem, itemCount, items, updateQuantity } = useCart();

  useEffect(() => {
    fetchMenu();
    const channel = supabase
      .channel('menu-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => {
        fetchMenu();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  async function fetchMenu() {
    const { data } = await supabase
      .from('menu_items')
      .select('*')
      .order('category')
      .order('name');
    if (data) setMenuItems(data as unknown as MenuItem[]);
    setLoading(false);
  }

  const filtered = menuItems.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === 'all' || item.category === category;
    return matchSearch && matchCategory;
  });

  const getCartQty = (id: string) => items.find(ci => ci.item.id === id)?.quantity || 0;

  function getImageUrl(item: MenuItem) {
    if (item.image_url) {
      if (item.image_url.startsWith('http')) return item.image_url;
      const { data } = supabase.storage.from('menu-images').getPublicUrl(item.image_url);
      return data.publicUrl;
    }
    return null;
  }

  return (
    <AppLayout>
      {/* Sticky Header */}
      <div className="sticky top-0 z-40 glass-surface px-4 pt-4 pb-3 border-b border-border/50">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold text-foreground">Menu 🍽️</h1>
            <p className="text-xs text-muted-foreground">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </p>
          </div>
          <Button
            variant="outline"
            size="icon"
            className="relative rounded-2xl h-10 w-10 shadow-soft"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingCart size={18} />
            {itemCount > 0 && (
              <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full gradient-accent text-[10px] font-bold text-accent-foreground flex items-center justify-center animate-scale-in shadow-soft">
                {itemCount}
              </span>
            )}
          </Button>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search food..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-11 rounded-2xl bg-card border-border/60 shadow-soft"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1 pb-0.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all duration-300 ${
                category === cat
                  ? 'gradient-primary text-primary-foreground shadow-soft scale-105'
                  : 'bg-card text-muted-foreground border border-border/60 hover:text-foreground hover:shadow-soft'
              }`}
            >
              {cat === 'all' ? '🍽 All' : CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Items */}
      <div className="px-4 py-4 space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl animate-shimmer shadow-soft" />
          ))
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <p className="text-5xl mb-3">🍽</p>
            <p className="text-muted-foreground text-sm font-medium">No items found</p>
            <p className="text-muted-foreground text-xs mt-1">Try a different search or category</p>
          </div>
        ) : (
          filtered.map((item, index) => {
            const qty = getCartQty(item.id);
            const imgUrl = getImageUrl(item);
            return (
              <div
                key={item.id}
                className={`relative rounded-2xl bg-card shadow-soft border border-border/40 p-4 card-hover animate-fade-in ${
                  !item.available ? 'opacity-50 grayscale' : ''
                }`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex gap-3">
                  {/* Image */}
                  <div className="w-20 h-20 rounded-2xl bg-secondary flex items-center justify-center text-2xl flex-shrink-0 overflow-hidden shadow-soft">
                    {imgUrl ? (
                      <img src={imgUrl} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-3xl">
                        {item.category === 'breakfast' ? '🌅' : item.category === 'lunch' ? '🍛' : item.category === 'snacks' ? '🍟' : '🥤'}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-sm text-foreground truncate">{item.name}</h3>
                          {item.is_special && (
                            <Sparkles size={13} className="text-accent flex-shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5 leading-relaxed">{item.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-base text-foreground">₹{item.price}</span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5 bg-secondary px-1.5 py-0.5 rounded-full">
                          <Clock size={9} /> {item.prep_time}m
                        </span>
                      </div>

                      {item.available ? (
                        qty > 0 ? (
                          <div className="flex items-center gap-1.5 bg-primary/10 rounded-2xl px-1 py-0.5">
                            <button
                              onClick={() => updateQuantity(item.id, qty - 1)}
                              className="w-8 h-8 rounded-xl flex items-center justify-center gradient-primary text-primary-foreground shadow-soft active:scale-90 transition-transform"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="text-sm font-extrabold text-primary w-5 text-center">{qty}</span>
                            <button
                              onClick={() => updateQuantity(item.id, qty + 1)}
                              className="w-8 h-8 rounded-xl flex items-center justify-center gradient-primary text-primary-foreground shadow-soft active:scale-90 transition-transform"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        ) : (
                          <Button 
                            size="sm" 
                            onClick={() => addItem(item)} 
                            className="h-9 rounded-2xl text-xs px-5 font-semibold shadow-soft active:scale-95 transition-transform"
                          >
                            Add
                          </Button>
                        )
                      ) : (
                        <Badge variant="destructive" className="text-[10px] rounded-xl">Sold Out</Badge>
                      )}
                    </div>
                  </div>
                </div>

                {item.is_special && (
                  <div className="absolute -top-2 -left-1">
                    <Badge variant="warning" className="text-[9px] px-2 py-0.5 rounded-xl shadow-soft font-bold">
                      ⭐ Special
                    </Badge>
                  </div>
                )}

                {item.stock > 0 && item.stock <= item.low_stock_threshold && item.available && (
                  <p className="text-[10px] text-destructive font-medium mt-2">🔥 Only {item.stock} left!</p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Floating Cart Bar */}
      {itemCount > 0 && (
        <div className="fixed bottom-20 left-4 right-4 z-40 max-w-2xl mx-auto animate-slide-up">
          <button
            onClick={() => setCartOpen(true)}
            className="w-full gradient-primary text-primary-foreground rounded-2xl p-4 shadow-elevated flex items-center justify-between active:scale-[0.97] transition-transform"
          >
            <span className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-primary-foreground/20 flex items-center justify-center">
                <ShoppingCart size={16} />
              </span>
              <span className="font-bold">{itemCount} item{itemCount > 1 ? 's' : ''}</span>
            </span>
            <span className="font-extrabold text-lg">
              ₹{items.reduce((s, ci) => s + ci.item.price * ci.quantity, 0)}
            </span>
          </button>
        </div>
      )}

      <CartSheet open={cartOpen} onOpenChange={setCartOpen} />
    </AppLayout>
  );
}
