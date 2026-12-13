import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Heart } from 'lucide-react';
import api from '../services/api';
import { setUser } from '../store/authSlice';
import { INDIAN_CITIES, VENDOR_CATEGORIES } from '../utils/formatters';
import { getDashboardHome } from '../components/layout/Navbar';

const coupleSetupSchema = z.object({
  partnerOneName: z.string().trim().min(2, 'Please enter the bride’s name'),
  partnerTwoName: z.string().trim().min(2, 'Please enter the groom’s name'),
  weddingDate: z.string().min(1, 'Please select your wedding date'),
  city: z.string().min(2, 'Please choose your wedding city'),
  totalBudget: z
    .string()
    .optional()
    .refine((val) => !val || (!Number.isNaN(Number(val)) && Number(val) >= 0), {
      message: 'Please enter a valid budget amount',
    }),
});

export default function OnboardingPage() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [checkingExisting, setCheckingExisting] = useState(user?.role === 'COUPLE');

  useEffect(() => {
    if (!user) return;
    if (user.role === 'PLANNER' || user.role === 'ADMIN') {
      navigate(getDashboardHome(user.role), { replace: true });
      return;
    }
    if (user.role === 'COUPLE') {
      api
        .get('/weddings/me')
        .then((res) => {
          if (res.data?.data?.wedding) {
            navigate('/dashboard', { replace: true });
          } else {
            setCheckingExisting(false);
          }
        })
        .catch(() => setCheckingExisting(false));
    }
  }, [user, navigate]);

  const coupleForm = useForm({
    resolver: zodResolver(coupleSetupSchema),
    defaultValues: {
      partnerOneName: '',
      partnerTwoName: '',
      weddingDate: '',
      city: 'Udaipur',
      totalBudget: '',
    },
  });

  const vendorForm = useForm({
    defaultValues: {
      businessName: '',
      category: 'Photographers',
      city: 'Mumbai',
      startingPrice: 75000,
      maxDailyBookings: 1,
      shortDescription: '',
      description: '',
    },
  });

  const handleCoupleSubmit = async (values) => {
    try {
      await api.put('/weddings/me', {
        partnerOneName: values.partnerOneName,
        partnerTwoName: values.partnerTwoName,
        weddingDate: values.weddingDate,
        city: values.city,
        totalBudget: values.totalBudget ? Number(values.totalBudget) : 0,
      });
      dispatch(setUser({ ...user, onboardingCompleted: true }));
      toast.success('Your wedding profile is ready!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save wedding details');
    }
  };

  const handleVendorSubmit = async (values) => {
    try {
      await api.put('/vendors/me/profile', values);
      dispatch(setUser({ ...user, onboardingCompleted: true }));
      toast.success('Vendor profile created!');
      navigate('/vendor/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create vendor profile');
    }
  };

  if (checkingExisting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-gold border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex items-center justify-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy text-ivory">
            <Heart className="h-4 w-4 fill-gold-light text-gold-light" />
          </span>
          <span className="font-serif text-2xl font-semibold text-charcoal">Wedora</span>
        </div>

        <div className="card-luxury p-6 sm:p-8">
          {user?.role === 'VENDOR' ? (
            <>
              <h1 className="font-serif text-2xl font-semibold text-charcoal">
                Set Up Your Vendor Studio
              </h1>
              <p className="mt-1 text-sm text-muted">
                Tell couples about your services, city, and starting INR pricing.
              </p>
              <form
                onSubmit={vendorForm.handleSubmit(handleVendorSubmit)}
                className="mt-6 space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                      Business Name
                    </label>
                    <input
                      required
                      {...vendorForm.register('businessName')}
                      placeholder="Royal Frames Studio"
                      className="input-luxury"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                      Category
                    </label>
                    <select {...vendorForm.register('category')} className="input-luxury">
                      {VENDOR_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                      Primary City
                    </label>
                    <select {...vendorForm.register('city')} className="input-luxury">
                      {INDIAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                      Starting Price (INR)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      required
                      {...vendorForm.register('startingPrice')}
                      className="input-luxury"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                    Short Tagline
                  </label>
                  <input
                    {...vendorForm.register('shortDescription')}
                    placeholder="Candid luxury storytelling across India"
                    className="input-luxury"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                    Full Business Description
                  </label>
                  <textarea
                    rows={4}
                    required
                    {...vendorForm.register('description')}
                    placeholder="Describe your signature style, team experience, and deliverables..."
                    className="input-luxury min-h-[110px]"
                  />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button type="submit" className="btn-primary flex-1">
                    Save & Go to Vendor Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/vendor/dashboard')}
                    className="btn-secondary"
                  >
                    Skip for now
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <h1 className="font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
                Set Up Your Wedding
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                Share a few basic details so we can personalize your countdown and vendor search.
              </p>

              <form
                onSubmit={coupleForm.handleSubmit(handleCoupleSubmit)}
                className="mt-6 space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="brideName"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal"
                    >
                      Bride’s Name *
                    </label>
                    <input
                      id="brideName"
                      {...coupleForm.register('partnerOneName')}
                      placeholder="e.g. Ananya Sharma"
                      className="input-luxury"
                    />
                    {coupleForm.formState.errors.partnerOneName && (
                      <p className="mt-1 text-xs text-burgundy">
                        {coupleForm.formState.errors.partnerOneName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="groomName"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal"
                    >
                      Groom’s Name *
                    </label>
                    <input
                      id="groomName"
                      {...coupleForm.register('partnerTwoName')}
                      placeholder="e.g. Rohan Mehta"
                      className="input-luxury"
                    />
                    {coupleForm.formState.errors.partnerTwoName && (
                      <p className="mt-1 text-xs text-burgundy">
                        {coupleForm.formState.errors.partnerTwoName.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="weddingDate"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal"
                    >
                      Wedding Date *
                    </label>
                    <input
                      id="weddingDate"
                      type="date"
                      {...coupleForm.register('weddingDate')}
                      className="input-luxury"
                    />
                    {coupleForm.formState.errors.weddingDate && (
                      <p className="mt-1 text-xs text-burgundy">
                        {coupleForm.formState.errors.weddingDate.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="weddingCity"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal"
                    >
                      Wedding City *
                    </label>
                    <select
                      id="weddingCity"
                      {...coupleForm.register('city')}
                      className="input-luxury"
                    >
                      {INDIAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    {coupleForm.formState.errors.city && (
                      <p className="mt-1 text-xs text-burgundy">
                        {coupleForm.formState.errors.city.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="weddingBudget"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-charcoal"
                  >
                    Wedding Budget in INR (Optional)
                  </label>
                  <input
                    id="weddingBudget"
                    type="number"
                    min={0}
                    {...coupleForm.register('totalBudget')}
                    placeholder="e.g. 2500000"
                    className="input-luxury"
                  />
                  {coupleForm.formState.errors.totalBudget && (
                    <p className="mt-1 text-xs text-burgundy">
                      {coupleForm.formState.errors.totalBudget.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={coupleForm.formState.isSubmitting}
                  className="btn-primary mt-2 w-full"
                >
                  {coupleForm.formState.isSubmitting
                    ? 'Saving Your Wedding...'
                    : 'Save & Continue to Dashboard'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
