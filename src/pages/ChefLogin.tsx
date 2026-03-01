import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { ChefHat, ArrowRight, Loader2, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

const CHEF_PASSWORD = '628400';

export default function ChefLogin() {
  const { loginAsChef } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await loginAsChef(password);
      toast.success('Welcome back, Chef! 👨‍🍳');
      navigate('/kitchen');
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-8">
      <Link to="/" className="absolute top-6 left-5 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft size={16} /> Back
      </Link>

      <div className="text-center mb-10 animate-fade-in">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center mx-auto mb-5 shadow-elevated animate-float">
          <ChefHat size={36} className="text-white" />
        </div>
        <h1 className="text-4xl font-extrabold text-foreground tracking-tight">
          Kitchen<span className="bg-gradient-to-r from-orange-500 to-amber-500 bg-clip-text text-transparent">Portal</span>
        </h1>
        <p className="text-muted-foreground mt-2 text-sm font-medium">Staff login · Kitchen management</p>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 animate-slide-up">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-center">
          <p className="text-xs text-amber-700 font-medium">🔒 Authorized kitchen staff only</p>
        </div>

        <h2 className="text-xl font-bold text-center text-foreground">Chef Sign In 👨‍🍳</h2>
        <p className="text-center text-xs text-muted-foreground -mt-2">Enter your password to access the kitchen</p>

        <div className="relative">
          <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type={showPassword ? 'text' : 'password'}
            placeholder="Chef password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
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

        <Button type="submit" className="w-full h-12 rounded-2xl text-base font-semibold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white" size="lg" disabled={loading}>
          {loading ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            <>
              Enter Kitchen
              <ArrowRight size={18} className="ml-1" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-12 text-center animate-fade-in">
        <p className="text-[10px] text-muted-foreground/60">CanteenFlow™ · Kitchen Portal</p>
      </div>
    </div>
  );
}
