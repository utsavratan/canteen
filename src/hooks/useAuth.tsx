import { useState, useEffect, createContext, useContext, ReactNode } from 'react';

export type UserRole = 'student' | 'admin' | 'chef';

interface AuthContextType {
  role: UserRole | null;
  loading: boolean;
  loginAsAdmin: (password: string) => Promise<void>;
  loginAsChef: (password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load role from localStorage on mount
    const savedRole = localStorage.getItem('userRole') as UserRole | null;
    if (savedRole) {
      setRole(savedRole);
    }
    setLoading(false);
  }, []);

  async function loginAsAdmin(password: string) {
    const ADMIN_PASSWORD = '628400';
    if (password !== ADMIN_PASSWORD) {
      throw new Error('Invalid password');
    }
    setRole('admin');
    localStorage.setItem('userRole', 'admin');
  }

  async function loginAsChef(password: string) {
    const CHEF_PASSWORD = '628400';
    if (password !== CHEF_PASSWORD) {
      throw new Error('Invalid password');
    }
    setRole('chef');
    localStorage.setItem('userRole', 'chef');
  }

  function logout() {
    setRole(null);
    localStorage.removeItem('userRole');
  }

  return (
    <AuthContext.Provider value={{ role, loading, loginAsAdmin, loginAsChef, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
