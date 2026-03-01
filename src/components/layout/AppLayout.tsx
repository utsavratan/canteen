import { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  UtensilsCrossed,
  ClipboardList,
  BarChart3,
  ChefHat,
  User,
  Settings,
} from 'lucide-react';

interface NavItem {
  path: string;
  label: string;
  icon: ReactNode;
}

const customerNav: NavItem[] = [
  { path: '/menu', label: 'Menu', icon: <UtensilsCrossed size={20} /> },
  { path: '/orders', label: 'Orders', icon: <ClipboardList size={20} /> },
  { path: '/profile', label: 'Profile', icon: <User size={20} /> },
];

const staffNav: NavItem[] = [
  { path: '/kitchen', label: 'Kitchen', icon: <ChefHat size={20} /> },
  { path: '/orders', label: 'Orders', icon: <ClipboardList size={20} /> },
  { path: '/profile', label: 'Profile', icon: <User size={20} /> },
];

const adminNav: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: <BarChart3 size={20} /> },
  { path: '/admin-menu', label: 'Menu', icon: <UtensilsCrossed size={20} /> },
  { path: '/kitchen', label: 'Kitchen', icon: <ChefHat size={20} /> },
  { path: '/settings', label: 'Settings', icon: <Settings size={20} /> },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const { role } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = role === 'admin' ? adminNav : role === 'staff' ? staffNav : customerNav;

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 pb-20 max-w-2xl mx-auto w-full">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 glass-surface border-t border-border/50 safe-bottom">
        <div className="max-w-2xl mx-auto flex justify-around items-center h-16">
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`relative flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl transition-all duration-300 min-w-[64px] ${
                  active
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className={`transition-all duration-300 ${active ? 'scale-110 -translate-y-0.5' : ''}`}>
                  {item.icon}
                </span>
                <span className={`text-[10px] font-medium transition-all ${active ? 'font-bold' : ''}`}>
                  {item.label}
                </span>
                {active && (
                  <span className="absolute -top-0 w-8 h-0.5 rounded-full gradient-primary animate-scale-in" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
