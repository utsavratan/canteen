import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Settings, LogOut, Users, QrCode, CreditCard, Loader2, UserPlus } from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { toast } from 'sonner';
import type { UserRole } from '@/types/canteen';

export default function SettingsPage() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);
  const [searchEmail, setSearchEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('staff');
  const [assigning, setAssigning] = useState(false);
  const [upiId, setUpiId] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);
  const [staffList, setStaffList] = useState<{ display_name: string; role: string }[]>([]);

  useEffect(() => {
    supabase
      .from('canteen_settings')
      .select('value')
      .eq('key', 'upi_id')
      .single()
      .then(({ data }) => {
        if (data) setUpiId(data.value);
      });
    loadStaff();
  }, []);

  async function loadStaff() {
    const { data: roles } = await supabase.from('user_roles').select('user_id, role');
    if (!roles) return;
    const nonStudentRoles = roles.filter(r => r.role !== 'student');
    if (nonStudentRoles.length === 0) return;

    const userIds = nonStudentRoles.map(r => r.user_id);
    const { data: profiles } = await supabase.from('profiles').select('user_id, display_name').in('user_id', userIds);

    const list = nonStudentRoles.map(r => ({
      display_name: profiles?.find(p => p.user_id === r.user_id)?.display_name || 'Unknown',
      role: r.role,
    }));
    setStaffList(list);
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  async function saveUpiId() {
    if (!upiId.trim()) { toast.error('Enter a UPI ID'); return; }
    setSavingUpi(true);
    try {
      const { data: existing } = await supabase
        .from('canteen_settings')
        .select('id')
        .eq('key', 'upi_id')
        .single();

      if (existing) {
        await supabase.from('canteen_settings').update({ value: upiId.trim() }).eq('key', 'upi_id');
      } else {
        await supabase.from('canteen_settings').insert({ key: 'upi_id', value: upiId.trim() });
      }
      toast.success('UPI ID saved!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSavingUpi(false);
    }
  }

  async function assignRole() {
    if (!searchEmail.trim()) { toast.error('Enter user email or name'); return; }
    setAssigning(true);
    try {
      // Search by display name or try email prefix
      const { data: profileData } = await supabase
        .from('profiles')
        .select('user_id, display_name')
        .or(`display_name.ilike.%${searchEmail.trim()}%`)
        .limit(1)
        .single();

      if (!profileData) {
        toast.error('User not found. Make sure they have signed up first.');
        setAssigning(false);
        return;
      }

      const { data: existingRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', profileData.user_id)
        .single();

      if (existingRole) {
        await supabase.from('user_roles').update({ role: newRole }).eq('user_id', profileData.user_id);
      } else {
        await supabase.from('user_roles').insert({ user_id: profileData.user_id, role: newRole });
      }

      toast.success(`${profileData.display_name} is now ${newRole}`);
      setRoleSheetOpen(false);
      setSearchEmail('');
      loadStaff();
    } catch (err: any) {
      toast.error(err.message || 'Failed to assign role');
    } finally {
      setAssigning(false);
    }
  }

  const menuUrl = `${window.location.origin}/menu`;

  return (
    <AppLayout>
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <Settings size={22} className="text-primary" />
          <h1 className="text-xl font-bold text-foreground">Settings</h1>
        </div>
      </div>

      <div className="px-4 py-3 space-y-3">
        {/* UPI Settings */}
        <div className="rounded-2xl bg-card shadow-soft border border-border/40 p-4 animate-fade-in">
          <h3 className="font-bold text-sm text-foreground mb-2 flex items-center gap-1.5">
            <CreditCard size={16} className="text-primary" /> UPI Payment Setup
          </h3>
          <p className="text-xs text-muted-foreground mb-3">
            Set your UPI ID to generate QR codes for customer payments.
          </p>
          <div className="flex gap-2">
            <Input
              placeholder="yourname@upi"
              value={upiId}
              onChange={e => setUpiId(e.target.value)}
              className="h-11 rounded-2xl bg-secondary/30 flex-1"
            />
            <Button onClick={saveUpiId} disabled={savingUpi} className="rounded-2xl">
              {savingUpi ? <Loader2 size={16} className="animate-spin" /> : 'Save'}
            </Button>
          </div>
          {upiId && (
            <div className="mt-3 p-3 rounded-xl bg-success/5 border border-success/20">
              <p className="text-xs text-success font-semibold">✓ UPI ID: {upiId}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">QR codes will use this for customer payments</p>
            </div>
          )}
        </div>

        {/* QR Menu */}
        <div className="rounded-2xl bg-card shadow-soft border border-border/40 p-4 animate-fade-in">
          <h3 className="font-bold text-sm text-foreground mb-2 flex items-center gap-1.5">
            <QrCode size={16} className="text-primary" /> QR Menu Access
          </h3>
          <p className="text-xs text-muted-foreground mb-3">Share this link for direct menu access:</p>
          <div className="bg-secondary/50 rounded-2xl p-3 text-xs text-foreground break-all font-mono border border-border/30">
            {menuUrl}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-2 rounded-2xl"
            onClick={() => {
              navigator.clipboard.writeText(menuUrl);
              toast.success('Link copied!');
            }}
          >
            Copy Link
          </Button>
        </div>

        {/* Team Members */}
        <div className="rounded-2xl bg-card shadow-soft border border-border/40 p-4 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-1.5">
              <Users size={16} className="text-primary" /> Team Members
            </h3>
            <Button variant="outline" size="sm" className="rounded-2xl text-xs" onClick={() => setRoleSheetOpen(true)}>
              <UserPlus size={14} /> Add
            </Button>
          </div>
          {staffList.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-3">No team members yet</p>
          ) : (
            <div className="space-y-2">
              {staffList.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-secondary/30">
                  <span className="text-sm font-medium text-foreground">{s.display_name}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg capitalize ${
                    s.role === 'admin' ? 'bg-primary/10 text-primary' : 'bg-accent/10 text-accent'
                  }`}>
                    {s.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sign Out */}
        <Button
          variant="outline"
          className="w-full text-destructive hover:bg-destructive/5 rounded-2xl"
          onClick={handleSignOut}
        >
          <LogOut size={16} />
          Sign Out
        </Button>
      </div>

      <Sheet open={roleSheetOpen} onOpenChange={setRoleSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl px-5 pb-8">
          <SheetHeader className="mb-4">
            <SheetTitle className="font-bold">Assign Role</SheetTitle>
            <SheetDescription>Search for a user by name and assign their role</SheetDescription>
          </SheetHeader>
          <div className="space-y-3">
            <Input placeholder="User name" value={searchEmail} onChange={e => setSearchEmail(e.target.value)} className="h-12 rounded-2xl bg-secondary/30" />
            <Select value={newRole} onValueChange={v => setNewRole(v as UserRole)}>
              <SelectTrigger className="h-12 rounded-2xl bg-secondary/30">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="staff">Kitchen Staff</SelectItem>
                <SelectItem value="student">Customer</SelectItem>
              </SelectContent>
            </Select>
            <Button className="w-full rounded-2xl" size="lg" onClick={assignRole} disabled={assigning}>
              {assigning && <Loader2 className="animate-spin" size={16} />}
              Assign Role
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </AppLayout>
  );
}
