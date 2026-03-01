import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LogOut, User, Shield } from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { useNavigate } from 'react-router-dom';

const ROLE_LABELS: Record<string, string> = {
  student: 'Customer',
  staff: 'Staff',
  admin: 'Admin',
};

export default function ProfilePage() {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <AppLayout>
      <div className="px-4 pt-8 pb-4">
        <div className="text-center mb-6 animate-fade-in">
          <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto mb-4 shadow-soft">
            <User size={36} className="text-primary" />
          </div>
          <h2 className="text-xl font-extrabold text-foreground">
            {profile?.display_name || user?.email?.split('@')[0] || 'User'}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">{user?.email || ''}</p>
          <Badge variant="info" className="mt-3 capitalize rounded-xl px-3 py-1">
            <Shield size={10} className="mr-1" />
            {ROLE_LABELS[role] || role}
          </Badge>
        </div>

        <div className="space-y-3 animate-slide-up">
          <div className="rounded-2xl bg-card shadow-soft border border-border/40 p-4">
            <h3 className="font-bold text-sm text-foreground mb-3">Account Details</h3>
            <div className="space-y-2.5 text-sm text-muted-foreground">
              <div className="flex justify-between items-center">
                <span>Role</span>
                <span className="capitalize font-semibold text-foreground">{ROLE_LABELS[role] || role}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Status</span>
                <span className="text-success font-semibold">● Active</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Email</span>
                <span className="font-medium text-foreground text-xs">{user?.email}</span>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            className="w-full text-destructive hover:bg-destructive/5 rounded-2xl"
            onClick={handleSignOut}
          >
            <LogOut size={16} />
            Sign Out
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
