import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, Loader2, UtensilsCrossed, Sparkles, ImagePlus, X } from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import type { MenuItem, FoodCategory } from '@/types/canteen';
import { CATEGORY_LABELS } from '@/types/canteen';
import { toast } from 'sonner';

const defaultItem = {
  name: '', description: '', price: 0, category: 'snacks' as FoodCategory,
  available: true, is_special: false, prep_time: 10, stock: 20, low_stock_threshold: 5,
  image_url: null as string | null,
};

export default function AdminMenu() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editItem, setEditItem] = useState<Partial<MenuItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetchItems(); }, []);

  async function fetchItems() {
    const { data } = await supabase.from('menu_items').select('*').order('category').order('name');
    if (data) setItems(data as unknown as MenuItem[]);
    setLoading(false);
  }

  function openAdd() {
    setEditItem({ ...defaultItem });
    setImagePreview(null);
    setSheetOpen(true);
  }

  function openEdit(item: MenuItem) {
    setEditItem({ ...item });
    if (item.image_url) {
      if (item.image_url.startsWith('http')) {
        setImagePreview(item.image_url);
      } else {
        const { data } = supabase.storage.from('menu-images').getPublicUrl(item.image_url);
        setImagePreview(data.publicUrl);
      }
    } else {
      setImagePreview(null);
    }
    setSheetOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    setUploading(true);
    const ext = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error } = await supabase.storage.from('menu-images').upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

    if (error) {
      toast.error('Upload failed: ' + error.message);
      setUploading(false);
      return;
    }

    setEditItem(prev => prev ? { ...prev, image_url: fileName } : prev);
    const { data } = supabase.storage.from('menu-images').getPublicUrl(fileName);
    setImagePreview(data.publicUrl);
    setUploading(false);
    toast.success('Image uploaded!');
  }

  function removeImage() {
    setEditItem(prev => prev ? { ...prev, image_url: null } : prev);
    setImagePreview(null);
  }

  async function handleSave() {
    if (!editItem?.name) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      const payload = {
        name: editItem.name,
        description: editItem.description || '',
        price: editItem.price || 0,
        category: editItem.category || 'snacks',
        available: editItem.available ?? true,
        is_special: editItem.is_special ?? false,
        prep_time: editItem.prep_time || 10,
        stock: editItem.stock || 0,
        low_stock_threshold: editItem.low_stock_threshold || 5,
        image_url: editItem.image_url || null,
      };
      if (editItem.id) {
        const { error } = await supabase.from('menu_items').update(payload).eq('id', editItem.id);
        if (error) throw error;
        toast.success('Item updated');
      } else {
        const { error } = await supabase.from('menu_items').insert(payload);
        if (error) throw error;
        toast.success('Item added');
      }
      setSheetOpen(false);
      fetchItems();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this item?')) return;
    const { error } = await supabase.from('menu_items').delete().eq('id', id);
    if (error) toast.error(error.message);
    else { toast.success('Item deleted'); fetchItems(); }
  }

  async function toggleAvailable(item: MenuItem) {
    await supabase.from('menu_items').update({ available: !item.available }).eq('id', item.id);
    fetchItems();
  }

  function getItemImage(item: MenuItem) {
    if (!item.image_url) return null;
    if (item.image_url.startsWith('http')) return item.image_url;
    const { data } = supabase.storage.from('menu-images').getPublicUrl(item.image_url);
    return data.publicUrl;
  }

  return (
    <AppLayout>
      <div className="sticky top-0 z-40 glass-surface px-4 pt-4 pb-3 border-b border-border/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UtensilsCrossed size={22} className="text-primary" />
            <h1 className="text-xl font-bold text-foreground">Menu Manager</h1>
          </div>
          <Button size="sm" onClick={openAdd} className="rounded-2xl shadow-soft">
            <Plus size={16} /> Add
          </Button>
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl animate-shimmer shadow-soft" />
          ))
        ) : items.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <p className="text-5xl mb-3">🍽</p>
            <p className="text-muted-foreground text-sm font-medium">No menu items yet</p>
            <Button className="mt-4 rounded-2xl" onClick={openAdd}>Add First Item</Button>
          </div>
        ) : (
          items.map(item => {
            const imgUrl = getItemImage(item);
            return (
              <div key={item.id} className="rounded-2xl bg-card shadow-soft border border-border/40 p-3 flex items-center gap-3 card-hover animate-fade-in">
                <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center text-xl flex-shrink-0 overflow-hidden shadow-soft">
                  {imgUrl ? (
                    <img src={imgUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{item.category === 'breakfast' ? '🌅' : item.category === 'lunch' ? '🍛' : item.category === 'snacks' ? '🍟' : '🥤'}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold text-sm truncate text-foreground">{item.name}</p>
                    {item.is_special && <Sparkles size={12} className="text-accent" />}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold">₹{item.price}</span>
                    <span>·</span>
                    <span>Stock: {item.stock}</span>
                    {item.stock <= item.low_stock_threshold && <Badge variant="destructive" className="text-[8px] px-1.5 rounded-lg">Low</Badge>}
                  </div>
                </div>
                <Switch checked={item.available} onCheckedChange={() => toggleAvailable(item)} />
                <button onClick={() => openEdit(item)} className="text-muted-foreground hover:text-primary p-1.5 rounded-xl hover:bg-primary/5 transition-colors">
                  <Pencil size={14} />
                </button>
                <button onClick={() => handleDelete(item.id)} className="text-muted-foreground hover:text-destructive p-1.5 rounded-xl hover:bg-destructive/5 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Add/Edit Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl max-h-[90vh] overflow-y-auto px-5 pb-8">
          <SheetHeader className="mb-4">
            <SheetTitle className="font-bold">{editItem?.id ? 'Edit Item' : 'Add New Item'}</SheetTitle>
            <SheetDescription>Fill in the details below</SheetDescription>
          </SheetHeader>
          {editItem && (
            <div className="space-y-3">
              {/* Image Upload */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2">Item Photo</p>
                {imagePreview ? (
                  <div className="relative w-full h-40 rounded-2xl overflow-hidden bg-secondary shadow-soft">
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      onClick={removeImage}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-card/80 backdrop-blur flex items-center justify-center text-destructive shadow-soft"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="w-full h-32 rounded-2xl border-2 border-dashed border-border bg-secondary/30 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                  >
                    {uploading ? (
                      <Loader2 size={24} className="animate-spin" />
                    ) : (
                      <>
                        <ImagePlus size={28} />
                        <span className="text-xs font-medium">Tap to upload photo</span>
                      </>
                    )}
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>

              <Input placeholder="Item name" value={editItem.name || ''} onChange={e => setEditItem({ ...editItem, name: e.target.value })} className="h-12 rounded-2xl bg-secondary/30" />
              <Input placeholder="Description" value={editItem.description || ''} onChange={e => setEditItem({ ...editItem, description: e.target.value })} className="h-12 rounded-2xl bg-secondary/30" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Price (₹)</label>
                  <Input type="number" placeholder="0" value={editItem.price || ''} onChange={e => setEditItem({ ...editItem, price: Number(e.target.value) })} className="h-12 rounded-2xl bg-secondary/30" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Stock</label>
                  <Input type="number" placeholder="0" value={editItem.stock || ''} onChange={e => setEditItem({ ...editItem, stock: Number(e.target.value) })} className="h-12 rounded-2xl bg-secondary/30" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Prep time (min)</label>
                  <Input type="number" placeholder="10" value={editItem.prep_time || ''} onChange={e => setEditItem({ ...editItem, prep_time: Number(e.target.value) })} className="h-12 rounded-2xl bg-secondary/30" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Category</label>
                  <Select value={editItem.category} onValueChange={v => setEditItem({ ...editItem, category: v as FoodCategory })}>
                    <SelectTrigger className="h-12 rounded-2xl bg-secondary/30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center justify-between py-3 px-1">
                <span className="text-sm font-medium text-foreground">⭐ Daily Special</span>
                <Switch checked={editItem.is_special || false} onCheckedChange={v => setEditItem({ ...editItem, is_special: v })} />
              </div>
              <Button className="w-full rounded-2xl" size="lg" onClick={handleSave} disabled={saving}>
                {saving && <Loader2 className="animate-spin" size={16} />}
                {editItem.id ? 'Update Item' : 'Add Item'}
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppLayout>
  );
}
