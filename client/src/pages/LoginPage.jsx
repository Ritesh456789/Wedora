import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Heart, Eye, EyeOff } from 'lucide-react';
import { loginUser } from '../store/authSlice';
import { getDashboardHome } from '../components/layout/Navbar';
import api from '../services/api';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const DEMO_ACCOUNTS = [
  { label: 'Couple Demo', email: 'couple@wedora.in' },
  { label: 'Vendor Demo', email: 'venue@wedora.in' },
  { label: 'Planner Demo', email: 'planner@wedora.in' },
  { label: 'Admin Demo', email: 'admin@wedora.in' },
];

export default function LoginPage() {
  const [showPass, setShowPass] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading } = useSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    const res = await dispatch(loginUser(values));
    if (loginUser.fulfilled.match(res)) {
      const signedInUser = res.payload.user;
      toast.success(`Welcome back, ${signedInUser.name}`);

      if (signedInUser.role === 'COUPLE') {
        try {
          const wRes = await api.get('/weddings/me');
          if (!wRes.data?.data?.wedding) {
            navigate('/onboarding', { replace: true });
            return;
          }
        } catch (_err) {
          // Fall back to dashboard route which also checks profile
        }
      }

      const from = location.state?.from?.pathname;
      navigate(from || getDashboardHome(signedInUser.role), { replace: true });
    } else {
      toast.error(res.payload || 'Sign in failed');
    }
  };

  const fillDemo = (email) => {
    setValue('email', email);
    setValue('password', 'Wedora@2026');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy text-ivory">
            <Heart className="h-5 w-5 fill-gold-light text-gold-light" />
          </span>
          <span className="font-serif text-2xl font-semibold text-charcoal">Wedora</span>
        </Link>

        <div className="card-luxury p-6 sm:p-8">
          <h1 className="font-serif text-2xl font-semibold text-charcoal">Welcome Back</h1>
          <p className="mt-1 text-sm text-muted">
            Sign in to continue planning or managing your wedding services.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal">
                Email Address
              </label>
              <input
                type="email"
                {...register('email')}
                placeholder="you@example.com"
                className="input-luxury"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-burgundy">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-medium uppercase tracking-wider text-charcoal">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-medium text-gold-dark hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="••••••••"
                  className="input-luxury pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-charcoal"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-burgundy">{errors.password.message}</p>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Quick Demo Account Switcher for Local Evaluation */}
          <div className="mt-6 rounded-xl border border-border bg-champagne/40 p-3.5">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Seeded Demo Accounts (Password: Wedora@2026)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => fillDemo(d.email)}
                  className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-medium text-charcoal hover:border-gold"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-muted">
            New to Wedora?{' '}
            <Link to="/register" className="font-medium text-burgundy hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
