import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  CalendarCheck,
  Package,
  Calendar,
  UserCheck,
  Wallet,
  Plus,
  Trash2,
  Upload,
  Star,
  ArrowRight,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import SafeImage from '../../components/common/SafeImage';
import Modal from '../../components/common/Modal';
import api from '../../services/api';
import { formatINR, INDIAN_CITIES, VENDOR_CATEGORIES } from '../../utils/formatters';

const VENDOR_NAV = [
  { to: '/vendor/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/vendor/bookings', label: 'Booking Requests', icon: CalendarCheck },
  { to: '/vendor/packages', label: 'Service Packages', icon: Package },
  { to: '/vendor/availability', label: 'Availability Dates', icon: Calendar },
  { to: '/vendor/profile', label: 'Business Profile', icon: UserCheck },
  { to: '/vendor/earnings', label: 'Earnings & Reviews', icon: Wallet },
];

export default function VendorPortalPage({ section = 'overview' }) {
  const [analytics, setAnalytics] = useState(null);
  const [vendor, setVendor] = useState(null);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [replyText, setReplyText] = useState({});

  const [pkgModal, setPkgModal] = useState(false);
  const [pkgForm, setPkgForm] = useState({
    title: '',
    description: '',
    price: '',
    durationHours: 8,
    deliverablesText: '',
    isPopular: false,
  });

  const [availForm, setAvailForm] = useState({
    dateKey: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    isBlocked: true,
    note: '',
  });

  const [profileForm, setProfileForm] = useState({
    businessName: '',
    category: 'Photographers',
    city: 'Mumbai',
    startingPrice: 50000,
    maxDailyBookings: 1,
    shortDescription: '',
    description: '',
    phone: '',
    email: '',
  });

  const loadAll = async () => {
    try {
      const profRes = await api.get('/vendors/me/profile');
      const v = profRes.data.data.vendor;
      setVendor(v);
      setPackages(profRes.data.data.packages || []);

      if (v) {
        setProfileForm({
          businessName: v.businessName || '',
          category: v.category || 'Photographers',
          city: v.city || 'Mumbai',
          startingPrice: v.startingPrice || 50000,
          maxDailyBookings: v.maxDailyBookings || 1,
          shortDescription: v.shortDescription || '',
          description: v.description || '',
          phone: v.phone || '',
          email: v.email || '',
        });

        const [aRes, bRes, avRes, rRes] = await Promise.all([
          api.get('/vendors/me/analytics'),
          api.get('/bookings'),
          api.get('/vendors/me/availability'),
          api.get(`/reviews/vendor/${v._id}`),
        ]);
        setAnalytics(aRes.data.data);
        setBookings(bRes.data.data.bookings || []);
        setAvailability(avRes.data.data.availability || []);
        setReviews(rRes.data.data.reviews || []);
      }
    } catch (_err) {
      // ignore initial empty profile
    }
  };

  useEffect(() => {
    loadAll();
  }, [section]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/vendors/me/profile', {
        ...profileForm,
        startingPrice: Number(profileForm.startingPrice),
        maxDailyBookings: Number(profileForm.maxDailyBookings),
      });
      toast.success('Vendor business profile saved');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    }
  };

  const handleImageUpload = async (e, endpoint) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      await api.post(endpoint, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Image uploaded');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    }
  };

  const handleCreatePackage = async (e) => {
    e.preventDefault();
    try {
      const deliverables = pkgForm.deliverablesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await api.post('/vendors/me/packages', {
        title: pkgForm.title,
        description: pkgForm.description,
        price: Number(pkgForm.price),
        durationHours: Number(pkgForm.durationHours),
        deliverables,
        isPopular: pkgForm.isPopular,
      });
      toast.success('Package added');
      setPkgModal(false);
      setPkgForm({ title: '', description: '', price: '', durationHours: 8, deliverablesText: '', isPopular: false });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add package');
    }
  };

  const handleDeletePackage = async (id) => {
    try {
      await api.delete(`/vendors/me/packages/${id}`);
      toast.success('Package removed');
      loadAll();
    } catch (_err) {
      toast.error('Failed to delete package');
    }
  };

  const handleBookingAction = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      toast.success(`Booking marked ${status}`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update booking');
    }
  };

  const handleSaveAvailability = async (e) => {
    e.preventDefault();
    try {
      await api.put('/vendors/me/availability', availForm);
      toast.success('Date availability updated');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update availability');
    }
  };

  const handleRespondReview = async (reviewId) => {
    const message = replyText[reviewId];
    if (!message) return;
    try {
      await api.post(`/reviews/${reviewId}/respond`, { message });
      toast.success('Response posted');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post response');
    }
  };

  const summary = analytics?.summary || {
    totalBookings: 0,
    pendingRequests: 0,
    confirmedBookings: 0,
    totalEarnings: 0,
    averageRating: 0,
  };

  return (
    <DashboardLayout title={vendor?.businessName || 'Vendor Studio'} navItems={VENDOR_NAV}>
      {!vendor && section !== 'profile' ? (
        <div className="card-luxury p-8 text-center">
          <h2 className="font-serif text-xl font-semibold">Complete Your Vendor Profile</h2>
          <p className="mt-2 text-sm text-muted">
            Publish your business profile in the Business Profile tab to receive bookings.
          </p>
        </div>
      ) : null}

      {section === 'overview' && vendor && (
        <div className="space-y-8">
          {/* 4 Essential Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Total Earnings</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-emerald-700">
                {formatINR(summary.totalEarnings)}
              </p>
            </div>
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Pending Requests</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-amber-700">
                {summary.pendingRequests}
              </p>
            </div>
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Confirmed Bookings</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-charcoal">
                {summary.confirmedBookings}
              </p>
            </div>
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Rating</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-gold-dark">
                {summary.averageRating ? `${summary.averageRating} ★` : 'New'}
              </p>
            </div>
          </section>

          {/* Quick Actions */}
          <section>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Link to="/vendor/bookings" className="btn-primary justify-start px-4 text-xs sm:text-sm">
                <CalendarCheck className="h-4 w-4 shrink-0" />
                Review Requests
              </Link>
              <Link to="/vendor/packages" className="btn-secondary justify-start px-4 text-xs sm:text-sm">
                <Package className="h-4 w-4 shrink-0 text-gold-dark" />
                Manage Packages
              </Link>
              <Link to="/vendor/availability" className="btn-secondary justify-start px-4 text-xs sm:text-sm">
                <Calendar className="h-4 w-4 shrink-0 text-gold-dark" />
                Block Dates
              </Link>
              <Link to="/vendor/profile" className="btn-secondary justify-start px-4 text-xs sm:text-sm">
                <UserCheck className="h-4 w-4 shrink-0 text-gold-dark" />
                Edit Profile
              </Link>
            </div>
          </section>

          {/* Relevant Booking Requests */}
          <section className="card-luxury p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-charcoal">
                Recent Booking Requests
              </h3>
              <Link
                to="/vendor/bookings"
                className="inline-flex items-center gap-1 text-xs font-medium text-burgundy hover:underline"
              >
                All bookings <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {bookings.length === 0 ? (
              <p className="text-sm text-muted">No booking requests received yet.</p>
            ) : (
              <div className="space-y-3">
                {bookings.slice(0, 4).map((b) => (
                  <div
                    key={b._id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-ivory/50 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-charcoal">
                          {b.weddingId?.partnerOneName} & {b.weddingId?.partnerTwoName}
                        </p>
                        <StatusBadge status={b.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {b.packageSnapshot?.title} • {b.dateKey} • {formatINR(b.totalAmount)}
                      </p>
                    </div>
                    {b.status === 'PENDING' && (
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => handleBookingAction(b._id, 'ACCEPTED')}
                          className="btn-primary px-3.5 py-1.5 text-xs"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBookingAction(b._id, 'REJECTED')}
                          className="btn-secondary px-3.5 py-1.5 text-xs text-burgundy"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {section === 'bookings' && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="card-luxury p-8 text-center text-sm text-muted">
              No booking requests received yet.
            </div>
          ) : (
            bookings.map((b) => (
              <div
                key={b._id}
                className="card-luxury flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-gold-dark">{b.bookingCode}</span>
                    <StatusBadge status={b.status} />
                    <StatusBadge status={b.paymentStatus} />
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-charcoal">
                    {b.weddingId?.partnerOneName} & {b.weddingId?.partnerTwoName}
                  </h3>
                  <p className="text-sm text-muted">
                    {b.packageSnapshot?.title} • {b.eventFunction} on {b.dateKey} •{' '}
                    <strong className="text-charcoal">{formatINR(b.totalAmount)}</strong>
                  </p>
                  {b.coupleNotes && <p className="text-xs italic text-muted">“{b.coupleNotes}”</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {b.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleBookingAction(b._id, 'ACCEPTED')}
                        className="btn-primary px-4 py-2 text-xs"
                      >
                        Accept Request
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBookingAction(b._id, 'REJECTED')}
                        className="btn-secondary px-4 py-2 text-xs text-burgundy"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {b.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b._id, 'COMPLETED')}
                      className="btn-burgundy px-4 py-2 text-xs"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'packages' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button type="button" onClick={() => setPkgModal(true)} className="btn-primary text-xs">
              <Plus className="h-4 w-4" />
              Create Package
            </button>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {packages.map((p) => (
              <div key={p._id} className="card-luxury flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-lg font-semibold text-charcoal">{p.title}</h3>
                    <button
                      type="button"
                      onClick={() => handleDeletePackage(p._id)}
                      className="text-muted hover:text-burgundy"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 font-serif text-xl font-semibold text-burgundy">
                    {formatINR(p.price)}
                  </p>
                  <p className="mt-2 text-sm text-muted">{p.description}</p>
                </div>
                <p className="mt-4 text-xs text-muted">{p.durationHours} hours coverage</p>
              </div>
            ))}
          </div>

          <Modal isOpen={pkgModal} onClose={() => setPkgModal(false)} title="Create Service Package">
            <form onSubmit={handleCreatePackage} className="space-y-4">
              <input
                required
                placeholder="Package Title"
                value={pkgForm.title}
                onChange={(e) => setPkgForm({ ...pkgForm, title: e.target.value })}
                className="input-luxury"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  min={500}
                  placeholder="Price (INR)"
                  value={pkgForm.price}
                  onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                  className="input-luxury"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Hours"
                  value={pkgForm.durationHours}
                  onChange={(e) => setPkgForm({ ...pkgForm, durationHours: e.target.value })}
                  className="input-luxury"
                />
              </div>
              <textarea
                required
                rows={3}
                placeholder="Package description..."
                value={pkgForm.description}
                onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                className="input-luxury min-h-[80px]"
              />
              <input
                placeholder="Deliverables (comma-separated)"
                value={pkgForm.deliverablesText}
                onChange={(e) => setPkgForm({ ...pkgForm, deliverablesText: e.target.value })}
                className="input-luxury"
              />
              <button type="submit" className="btn-primary w-full">
                Save Package
              </button>
            </form>
          </Modal>
        </div>
      )}

      {section === 'availability' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveAvailability} className="card-luxury space-y-4 p-6 lg:col-span-5">
            <h3 className="font-serif text-lg font-semibold">Manage Date Availability</h3>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Date</label>
              <input
                type="date"
                required
                value={availForm.dateKey}
                onChange={(e) => setAvailForm({ ...availForm, dateKey: e.target.value })}
                className="input-luxury"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={availForm.isBlocked}
                onChange={(e) => setAvailForm({ ...availForm, isBlocked: e.target.checked })}
                className="h-4 w-4 accent-gold"
              />
              Mark this date unavailable / blocked
            </label>
            <input
              placeholder="Note (e.g. Private family event)"
              value={availForm.note}
              onChange={(e) => setAvailForm({ ...availForm, note: e.target.value })}
              className="input-luxury"
            />
            <button type="submit" className="btn-primary w-full">
              Save Availability
            </button>
          </form>

          <div className="card-luxury p-6 lg:col-span-7">
            <h3 className="font-serif text-lg font-semibold">Configured Dates</h3>
            <div className="mt-4 space-y-2.5">
              {availability.length === 0 ? (
                <p className="text-sm text-muted">No blocked dates configured.</p>
              ) : (
                availability.map((a) => (
                  <div
                    key={a._id}
                    className="flex items-center justify-between rounded-xl border border-border p-3 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-charcoal">{a.dateKey}</span>
                      {a.note && <span className="ml-2 text-xs text-muted">({a.note})</span>}
                    </div>
                    <StatusBadge status={a.isBlocked ? 'REJECTED' : 'APPROVED'} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {section === 'profile' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveProfile} className="card-luxury space-y-4 p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold">Business Profile</h2>
              {vendor && <StatusBadge status={vendor.verificationStatus} />}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                required
                placeholder="Business Name"
                value={profileForm.businessName}
                onChange={(e) => setProfileForm({ ...profileForm, businessName: e.target.value })}
                className="input-luxury"
              />
              <select
                value={profileForm.category}
                onChange={(e) => setProfileForm({ ...profileForm, category: e.target.value })}
                className="input-luxury"
              >
                {VENDOR_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                className="input-luxury"
              >
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1000}
                placeholder="Starting Price (INR)"
                value={profileForm.startingPrice}
                onChange={(e) => setProfileForm({ ...profileForm, startingPrice: e.target.value })}
                className="input-luxury"
              />
            </div>
            <input
              placeholder="Short description"
              value={profileForm.shortDescription}
              onChange={(e) => setProfileForm({ ...profileForm, shortDescription: e.target.value })}
              className="input-luxury"
            />
            <textarea
              rows={4}
              required
              placeholder="Full business description..."
              value={profileForm.description}
              onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
              className="input-luxury min-h-[100px]"
            />
            <button type="submit" className="btn-primary">
              Save Business Profile
            </button>
          </form>

          {vendor && (
            <div className="card-luxury space-y-4 p-6 lg:col-span-5">
              <h3 className="font-serif text-lg font-semibold">Cover & Portfolio Images</h3>
              <SafeImage
                src={vendor.coverImage?.url}
                alt="Vendor cover"
                className="aspect-[16/10] w-full rounded-xl object-cover"
              />
              <div className="flex flex-wrap gap-2">
                <label className="btn-secondary flex-1 cursor-pointer text-xs">
                  <Upload className="h-4 w-4" />
                  Cover Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, '/vendors/me/cover')}
                    className="hidden"
                  />
                </label>
                <label className="btn-primary flex-1 cursor-pointer text-xs">
                  <Plus className="h-4 w-4" />
                  Add Portfolio
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, '/vendors/me/portfolio')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'earnings' && (
        <div className="space-y-6">
          <div className="card-luxury p-5">
            <h3 className="font-serif text-lg font-semibold">Recent Earnings Transactions</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="py-2 pr-4">Reference</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(analytics?.recentPayments || []).map((p) => (
                    <tr key={p._id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{p.transactionRef}</td>
                      <td className="py-2.5 pr-4 text-xs">{p.paymentType}</td>
                      <td className="py-2.5 pr-4 font-semibold text-emerald-700">
                        {formatINR(p.amount)}
                      </td>
                      <td className="py-2.5">
                        <StatusBadge status={p.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card-luxury p-5">
            <h3 className="font-serif text-lg font-semibold">Client Reviews ({reviews.length})</h3>
            <div className="mt-4 space-y-4">
              {reviews.map((r) => (
                <div key={r._id} className="rounded-xl border border-border p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-charcoal">
                      {r.coupleUserId?.name || 'Couple'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold">
                      <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                      {r.rating}.0
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-muted">{r.comment}</p>
                  {r.vendorResponse?.message ? (
                    <p className="mt-2 rounded-lg bg-champagne/50 p-2.5 text-xs text-charcoal">
                      <strong>Your Reply:</strong> {r.vendorResponse.message}
                    </p>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <input
                        placeholder="Write a warm response..."
                        value={replyText[r._id] || ''}
                        onChange={(e) => setReplyText({ ...replyText, [r._id]: e.target.value })}
                        className="input-luxury flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => handleRespondReview(r._id)}
                        className="btn-secondary px-4 py-2 text-xs"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
