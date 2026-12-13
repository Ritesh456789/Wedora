import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  MapPin,
  Star,
  ShieldCheck,
  Check,
  Calendar,
  ArrowLeft,
  Clock,
  Flag,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import SafeImage from '../components/common/SafeImage';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { formatINR, formatDate, EVENT_TYPES } from '../utils/formatters';

export default function VendorDetailPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [eventDate, setEventDate] = useState(
    new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10)
  );
  const [eventFunction, setEventFunction] = useState('Wedding');
  const [coupleNotes, setCoupleNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/vendors/${idOrSlug}`)
      .then((res) => setData(res.data.data))
      .catch(() => toast.error('Vendor not found'))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  const openBookingForPackage = (pkg) => {
    if (!user) {
      toast.error('Please sign in as a couple to request a booking');
      navigate('/login');
      return;
    }
    if (user.role !== 'COUPLE') {
      toast.error('Only couple accounts can submit booking requests');
      return;
    }
    setSelectedPkg(pkg);
    setBookingModalOpen(true);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPkg || !data?.vendor) return;
    setSubmitting(true);
    try {
      await api.post('/bookings', {
        vendorId: data.vendor._id,
        packageId: selectedPkg._id,
        eventDate,
        eventFunction,
        coupleNotes,
      });
      toast.success('Booking request submitted! Vendor has been notified.');
      setBookingModalOpen(false);
      navigate('/dashboard/bookings');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportReview = async (reviewId) => {
    if (!user) {
      toast.error('Sign in to report content');
      return;
    }
    try {
      await api.post(`/reviews/${reviewId}/report`, {
        reason: 'Flagged by user for moderation review',
      });
      toast.success('Review flagged for admin moderation');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not flag review');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="h-80 animate-pulse rounded-2xl bg-champagne" />
        </div>
      </div>
    );
  }

  if (!data?.vendor) {
    return (
      <div className="min-h-screen bg-ivory">
        <Navbar />
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h1 className="font-serif text-2xl font-semibold">Vendor Not Found</h1>
          <Link to="/vendors" className="btn-primary mt-4">
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const { vendor, packages = [], reviews = [], blockedDates = [] } = data;

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/vendors"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-charcoal"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Vendors
        </Link>

        {/* Hero Header */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-border bg-white p-2 shadow-soft">
              <SafeImage
                src={vendor.coverImage?.url}
                alt={vendor.businessName}
                className="aspect-[16/10] w-full rounded-xl object-cover"
              />
            </div>

            {vendor.portfolioImages?.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {vendor.portfolioImages.map((img) => (
                  <div
                    key={img._id || img.url}
                    className="overflow-hidden rounded-xl border border-border bg-white"
                  >
                    <SafeImage
                      src={img.url}
                      alt={img.caption || vendor.businessName}
                      className="aspect-square w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="card-luxury p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-champagne px-3 py-1 text-xs font-medium text-gold-dark">
                  {vendor.category}
                </span>
                {vendor.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified Vendor
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
                {vendor.businessName}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-gold-dark" />
                  {vendor.city}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-charcoal">
                  <Star className="h-4 w-4 fill-gold text-gold" />
                  {vendor.averageRating ? vendor.averageRating.toFixed(1) : 'New'} ({vendor.totalReviews} reviews)
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-charcoal/90">
                {vendor.description}
              </p>

              <div className="mt-6 rounded-xl border border-border bg-ivory p-4">
                <span className="text-xs uppercase tracking-wider text-muted">
                  Starting Investment
                </span>
                <p className="mt-1 font-serif text-2xl font-semibold text-charcoal">
                  {formatINR(vendor.startingPrice)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Accepts up to {vendor.maxDailyBookings || 1} booking(s) per date
                </p>
              </div>

              {blockedDates.length > 0 && (
                <div className="mt-4 rounded-xl bg-champagne/50 p-3.5 text-xs text-muted">
                  <p className="font-semibold text-charcoal">Unavailable / Blocked Dates:</p>
                  <p className="mt-1">{blockedDates.map((d) => d.dateKey).join(', ')}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Packages */}
        <section className="mt-12">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">Service Packages</h2>
          {packages.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No packages published yet.</p>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <div
                  key={pkg._id}
                  className={`card-luxury flex flex-col justify-between p-6 ${
                    pkg.isPopular ? 'border-gold ring-1 ring-gold/40' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-xl font-semibold text-charcoal">{pkg.title}</h3>
                      {pkg.isPopular && (
                        <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-[11px] font-semibold text-gold-dark">
                          Popular
                        </span>
                      )}
                    </div>
                    <p className="mt-2 font-serif text-2xl font-semibold text-burgundy">
                      {formatINR(pkg.price)}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
                      <Clock className="h-3.5 w-3.5" />
                      {pkg.durationHours || 8} hours coverage
                    </p>
                    <p className="mt-3 text-sm text-muted">{pkg.description}</p>
                    {pkg.deliverables?.length > 0 && (
                      <ul className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                        {pkg.deliverables.map((d) => (
                          <li key={d} className="flex items-start gap-2 text-charcoal/90">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openBookingForPackage(pkg)}
                    className="btn-primary mt-6 w-full"
                  >
                    <Calendar className="h-4 w-4" />
                    Request Booking
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Reviews */}
        <section className="mt-14">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">
            Verified Couple Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-border bg-white p-6 text-sm text-muted">
              No reviews yet. Reviews are unlocked exclusively after completed bookings.
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
              {reviews.map((rev) => (
                <div key={rev._id} className="card-luxury p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-charcoal">
                        {rev.coupleUserId?.name || 'Verified Couple'}
                      </p>
                      <p className="text-xs text-muted">{formatDate(rev.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-champagne px-2.5 py-0.5 text-xs font-semibold text-charcoal">
                        <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                        {rev.rating}.0
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReportReview(rev._id)}
                        title="Report review"
                        className="text-muted hover:text-burgundy"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {rev.title && (
                    <h4 className="mt-3 font-serif text-base font-semibold text-charcoal">
                      {rev.title}
                    </h4>
                  )}
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{rev.comment}</p>
                  {rev.vendorResponse?.message && (
                    <div className="mt-4 rounded-xl border border-border bg-ivory p-3.5 text-xs">
                      <p className="font-semibold text-charcoal">Vendor Response:</p>
                      <p className="mt-1 text-muted">{rev.vendorResponse.message}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Booking Modal */}
      <Modal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        title={`Request Booking — ${selectedPkg?.title || ''}`}
      >
        <form onSubmit={handleBookingSubmit} className="space-y-4">
          <div className="rounded-xl bg-champagne/60 p-3.5 text-sm">
            <p className="font-medium text-charcoal">{vendor.businessName}</p>
            <p className="text-xs text-muted">
              Package Total: <span className="font-semibold text-charcoal">{formatINR(selectedPkg?.price)}</span>{' '}
              • 25% Advance: {formatINR(Math.round((selectedPkg?.price || 0) * 0.25))}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Event Date
            </label>
            <input
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="input-luxury"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Wedding Function
            </label>
            <select
              value={eventFunction}
              onChange={(e) => setEventFunction(e.target.value)}
              className="input-luxury"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Notes for Vendor
            </label>
            <textarea
              rows={3}
              value={coupleNotes}
              onChange={(e) => setCoupleNotes(e.target.value)}
              placeholder="Share guest count, venue location, or theme preferences..."
              className="input-luxury min-h-[90px]"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Checking Availability & Sending...' : 'Send Booking Request'}
          </button>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
