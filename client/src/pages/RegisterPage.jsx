import React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Heart } from 'lucide-react';
import { registerUser } from '../store/authSlice';

const schema = z.object({
  name: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().optional(),
  role: z.enum(['COUPLE', 'VENDOR', 'PLANNER']),
  password: z
    .string()
    .min(8, 'Minimum 8 characters')
    .regex(/[A-Z]/, 'Include at least 1 uppercase letter')
    .regex(/[0-9]/, 'Include at least 1 number'),
});

const ROLE_OPTIONS = [
  { value: 'COUPLE', label: 'Couple', desc: 'Plan your wedding & book vendors' },
  { value: 'VENDOR', label: 'Vendor', desc: 'Showcase services & packages' },
  { value: 'PLANNER', label: 'Wedding Planner', desc: 'Coordinate client weddings' },
];

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = ['COUPLE', 'VENDOR', 'PLANNER'].includes(searchParams.get('role'))
    ? searchParams.get('role')
    : 'COUPLE';

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { role: initialRole },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values) => {
    const res = await dispatch(registerUser(values));
    if (registerUser.fulfilled.match(res)) {
      toast.success('Welcome to Wedora! Let’s set up your profile.');
      navigate('/onboarding', { replace: true });
    } else {
      toast.error(res.payload || 'Registration failed');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-lg">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy text-ivory">
            <Heart className="h-5 w-5 fill-gold-light text-gold-light" />
          </span>
          <span className="font-serif text-2xl font-semibold text-charcoal">Wedora</span>
        </Link>

        <div className="card-luxury p-6 sm:p-8">
          <h1 className="font-serif text-2xl font-semibold text-charcoal">Create Your Account</h1>
          <p className="mt-1 text-sm text-muted">
            Join India’s premier wedding planning & vendor marketplace.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-charcoal">
                I am joining as
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {ROLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setValue('role', opt.value)}
                    className={`rounded-xl border p-3 text-left transition ${
                      selectedRole === opt.value
                        ? 'border-gold bg-champagne/70 ring-2 ring-gold/25'
                        : 'border-border bg-white hover:bg-champagne/30'
                    }`}
                  >
                    <span className="block text-sm font-semibold text-charcoal">{opt.label}</span>
                    <span className="mt-0.5 block text-[11px] text-muted">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal">
                  Full Name
                </label>
                <input
                  type="text"
                  {...register('name')}
                  placeholder="Ananya Sharma"
                  className="input-luxury"
                />
                {errors.name && <p className="mt-1 text-xs text-burgundy">{errors.name.message}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal">
                  Phone (India)
                </label>
                <input
                  type="tel"
                  {...register('phone')}
                  placeholder="+91 98200 12345"
                  className="input-luxury"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal">
                Email Address
              </label>
              <input
                type="email"
                {...register('email')}
                placeholder="ananya@example.com"
                className="input-luxury"
              />
              {errors.email && <p className="mt-1 text-xs text-burgundy">{errors.email.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal">
                Password
              </label>
              <input
                type="password"
                {...register('password')}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                className="input-luxury"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-burgundy">{errors.password.message}</p>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Creating Account...' : 'Create Wedora Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-burgundy hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
