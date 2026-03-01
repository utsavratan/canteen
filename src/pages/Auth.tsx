import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { UtensilsCrossed, ArrowRight, Loader2, Mail, Lock, User, Eye, EyeOff, ChefHat, Shield } from 'lucide-react';
import { toast } from 'sonner';

export default function Auth() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'signup') {
        await signUp(email, password, name);
        toast.success('Account created successfully!');
        await signIn(email, password);
      } else {
        await signIn(email, password);
        toast.success('Welcome back! 👋');
      }
      navigate('/menu');
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-8">
      {/* Hero */}
      <div className="text-center mb-10 animate-fade-in">
        <div className="w-20 h-20 rounded-3xl gradient-primary flex items-center justify-center mx-auto mb-5 shadow-elevated animate-float">
          <UtensilsCrossed size={36} className="text-primary-foreground" />
        </div>
        <h1 className="text-4xl font-extrabold text-foreground tracking-tight">
          Canteen<span className="text-gradient-primary">Flow</span>
        </h1>
        <p className="text-muted-foreground mt-2 text-sm font-medium">Smart canteen · Zero queues · Instant orders</p>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 animate-slide-up">
        {/* Mode Toggle */}
        <div className="flex rounded-2xl bg-secondary/60 p-1 mb-2">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
              mode === 'login'
                ? 'gradient-primary text-primary-foreground shadow-soft'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
              mode === 'signup'
                ? 'gradient-primary text-primary-foreground shadow-soft'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Create Account
          </button>
        </div>

        <h2 className="text-xl font-bold text-center text-foreground">
          {mode === 'login' ? 'Welcome back! 👋' : 'Join CanteenFlow ✨'}
        </h2>
        <p className="text-center text-xs text-muted-foreground -mt-2">
          {mode === 'login' ? 'Sign in to place your order' : 'Create your account to get started'}
        </p>

        {mode === 'signup' && (
          <div className="relative animate-slide-up">
            <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="pl-10 h-12 rounded-2xl bg-card border-border/60 shadow-soft focus:shadow-card transition-shadow"
            />
          </div>
        )}

        <div className="relative">
          <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="pl-10 h-12 rounded-2xl bg-card border-border/60 shadow-soft focus:shadow-card transition-shadow"
          />
        </div>

        <div className="relative">
          <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="pl-10 pr-10 h-12 rounded-2xl bg-card border-border/60 shadow-soft focus:shadow-card transition-shadow"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <Button type="submit" className="w-full h-12 rounded-2xl text-base font-semibold" size="lg" disabled={loading}>
          {loading ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            <>
              {mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight size={18} className="ml-1" />
            </>
          )}
        </Button>

        <p className="text-center text-xs text-muted-foreground pt-2">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            className="text-primary font-semibold hover:underline"
          >
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </form>

      {/* Staff/Admin Access Links */}
      <div className="mt-8 w-full max-w-sm space-y-2 animate-fade-in">
        <div className="flex gap-2">
          <Link
            to="/chefs"
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-card border border-border/60 text-muted-foreground hover:text-foreground hover:shadow-soft transition-all text-xs font-semibold"
          >
            <ChefHat size={16} /> Kitchen Staff
          </Link>
          <Link
            to="/administrator"
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-card border border-border/60 text-muted-foreground hover:text-foreground hover:shadow-soft transition-all text-xs font-semibold"
          >
            <Shield size={16} /> Admin Panel
          </Link>
        </div>
      </div>

      <div className="mt-8 text-center animate-fade-in">
        <p className="text-[10px] text-muted-foreground/60">Powered by CanteenFlow™</p>
      </div>
    </div>
  );
}
