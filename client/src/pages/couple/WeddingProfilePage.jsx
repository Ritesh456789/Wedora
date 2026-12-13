import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Upload, UserPlus, Trash2, Wallet, Users, CalendarDays, CheckSquare, Mail } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import SafeImage from '../../components/common/SafeImage';
import api from '../../services/api';
import { INDIAN_CITIES } from '../../utils/formatters';

export default function WeddingProfilePage() {
  const [wedding, setWedding] = useState(null);
  const [planners, setPlanners] = useState([]);
  const [plannerEmail, setPlannerEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset } = useForm();

  const loadWedding = async () => {
    try {
      const res = await api.get('/weddings/me');
      const w = res.data.data.wedding;
      setWedding(w);
      setPlanners(res.data.data.planners || []);
      if (w) {
        reset({
          partnerOneName: w.partnerOneName,
          partnerTwoName: w.partnerTwoName,
          weddingDate: w.weddingDate?.slice(0, 10),
          city: w.city,
          venueName: w.venueName,
          estimatedGuests: w.estimatedGuests,
          totalBudget: w.totalBudget,
          theme: w.theme,
          description: w.description,
        });
      }
    } catch (_err) {
      // ignore
    }
  };

  useEffect(() => {
    loadWedding();
  }, []);

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const res = await api.put('/weddings/me', values);
      setWedding(res.data.data.wedding);
      toast.success('Wedding profile saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save wedding profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    try {
      const res = await api.post('/weddings/me/cover', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setWedding((prev) => ({ ...prev, coverImage: res.data.data.coverImage }));
      toast.success('Cover image updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    }
  };

  const handleAssignPlanner = async (e) => {
    e.preventDefault();
    if (!wedding?._id || !plannerEmail) return;
    try {
      await api.post(`/weddings/${wedding._id}/planners`, { plannerEmail });
      toast.success('Wedding planner assigned');
      setPlannerEmail('');
      loadWedding();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not assign planner');
    }
  };

  const handleRevokePlanner = async (plannerUserId) => {
    if (!wedding?._id) return;
    try {
      await api.delete(`/weddings/${wedding._id}/planners/${plannerUserId}`);
      toast.success('Planner access revoked');
      loadWedding();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not revoke planner');
    }
  };

  return (
    <DashboardLayout title="My Wedding Profile" navItems={COUPLE_NAV_ITEMS}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card-luxury p-6 lg:col-span-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-semibold text-charcoal">Wedding Details</h2>
              {wedding?.uniqueCode && (
                <p className="text-xs font-medium text-gold-dark">
                  Wedding ID: {wedding.uniqueCode}
                </p>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Partner 1 Name
                </label>
                <input required {...register('partnerOneName')} className="input-luxury" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Partner 2 Name
                </label>
                <input required {...register('partnerTwoName')} className="input-luxury" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Wedding Date
                </label>
                <input type="date" required {...register('weddingDate')} className="input-luxury" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Wedding City
                </label>
                <select {...register('city')} className="input-luxury">
                  {INDIAN_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Venue Name
                </label>
                <input {...register('venueName')} placeholder="Taj Aravalli" className="input-luxury" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Wedding Theme
                </label>
                <input {...register('theme')} placeholder="Royal Heritage Ivory" className="input-luxury" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Estimated Guests
                </label>
                <input type="number" min={1} {...register('estimatedGuests')} className="input-luxury" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Total Budget (INR)
                </label>
                <input type="number" min={0} {...register('totalBudget')} className="input-luxury" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Wedding Description
              </label>
              <textarea
                rows={4}
                {...register('description')}
                className="input-luxury min-h-[100px]"
              />
            </div>

            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Wedding Profile'}
            </button>
          </form>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="card-luxury p-5">
            <h3 className="font-serif text-lg font-semibold text-charcoal">Cover Image</h3>
            <div className="mt-3 overflow-hidden rounded-xl border border-border bg-champagne">
              <SafeImage
                src={wedding?.coverImage?.url || '/images/couple-hero.png'}
                alt="Wedding cover"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
            {wedding && (
              <label className="btn-secondary mt-4 w-full cursor-pointer">
                <Upload className="h-4 w-4" />
                Upload New Cover
                <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
              </label>
            )}
          </div>

          {wedding && (
            <div className="card-luxury p-5">
              <h3 className="font-serif text-lg font-semibold text-charcoal">
                Planning Tools
              </h3>
              <p className="mt-1 text-xs text-muted">
                Optional tools to organize your wedding details.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2">
                <Link to="/dashboard/budget" className="btn-secondary justify-start px-3.5 py-2 text-xs">
                  <Wallet className="h-4 w-4 text-gold-dark" /> Budget & Expenses
                </Link>
                <Link to="/dashboard/guests" className="btn-secondary justify-start px-3.5 py-2 text-xs">
                  <Users className="h-4 w-4 text-gold-dark" /> Guest List & RSVPs
                </Link>
                <Link to="/dashboard/events" className="btn-secondary justify-start px-3.5 py-2 text-xs">
                  <CalendarDays className="h-4 w-4 text-gold-dark" /> Events & Schedule
                </Link>
                <Link to="/dashboard/tasks" className="btn-secondary justify-start px-3.5 py-2 text-xs">
                  <CheckSquare className="h-4 w-4 text-gold-dark" /> Wedding Checklist
                </Link>
                <Link to="/dashboard/invitations" className="btn-secondary justify-start px-3.5 py-2 text-xs">
                  <Mail className="h-4 w-4 text-gold-dark" /> Digital Invitation
                </Link>
              </div>
            </div>
          )}

          {wedding && (
            <div className="card-luxury p-5">
              <h3 className="font-serif text-lg font-semibold text-charcoal">
                Wedding Planner Access
              </h3>
              <p className="mt-1 text-xs text-muted">
                Grant a registered Wedora Wedding Planner permission to coordinate events & tasks.
              </p>

              <form onSubmit={handleAssignPlanner} className="mt-4 flex flex-col gap-2">
                <input
                  type="email"
                  required
                  value={plannerEmail}
                  onChange={(e) => setPlannerEmail(e.target.value)}
                  placeholder="planner@wedora.in"
                  className="input-luxury"
                />
                <button type="submit" className="btn-secondary w-full">
                  <UserPlus className="h-4 w-4" />
                  Assign Planner
                </button>
              </form>

              {planners.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-border pt-3">
                  {planners.map((p) => (
                    <div
                      key={p._id}
                      className="flex items-center justify-between rounded-xl bg-ivory p-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-charcoal">
                          {p.plannerUserId?.name}
                        </p>
                        <p className="truncate text-muted">{p.plannerUserId?.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRevokePlanner(p.plannerUserId?._id)}
                        className="text-burgundy hover:opacity-80"
                        aria-label="Revoke planner"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
