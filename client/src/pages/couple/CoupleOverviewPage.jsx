import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Calendar, MapPin, Search, ArrowRight, Heart } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import StatusBadge from '../../components/common/StatusBadge';
import api from '../../services/api';
import { formatDate, formatINR } from '../../utils/formatters';

export default function CoupleOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/weddings/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load your dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (!loading && data && !data.hasWedding) {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <DashboardLayout title="Overview" navItems={COUPLE_NAV_ITEMS}>
      {loading ? (
        <div className="space-y-6">
          <div className="h-36 animate-pulse rounded-2xl bg-champagne" />
          <div className="h-48 animate-pulse rounded-2xl bg-champagne/70" />
        </div>
      ) : error ? (
        <div className="card-luxury p-6 text-center text-sm text-burgundy">{error}</div>
      ) : (
        <div className="space-y-8">
          {/* A. Welcome Section & B. Wedding Countdown */}
          <section className="card-luxury p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
                  Welcome to Wedora ❤️
                </h2>
                <p className="mt-1 text-base text-muted">Your wedding journey starts here.</p>

                <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-charcoal">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Heart className="h-4 w-4 text-burgundy" />
                    {data.wedding.partnerOneName} & {data.wedding.partnerTwoName}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <Calendar className="h-4 w-4 text-gold-dark" />
                    {formatDate(data.wedding.weddingDate)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <MapPin className="h-4 w-4 text-gold-dark" />
                    {data.wedding.city}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <div className="rounded-2xl border border-border bg-ivory px-6 py-4 text-center">
                  <p className="font-serif text-3xl font-semibold text-burgundy sm:text-4xl">
                    {data.metrics.daysRemaining}
                  </p>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">
                    Days to Go
                  </p>
                </div>

                {/* C. Main Action */}
                <Link to="/vendors" className="btn-primary px-6 py-3 text-sm sm:text-base">
                  <Search className="h-4 w-4" />
                  Explore Vendors
                </Link>
              </div>
            </div>
          </section>

          {/* D. My Bookings Preview */}
          <section className="card-luxury p-6 sm:p-8">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-charcoal">My Bookings</h3>
                <p className="mt-0.5 text-xs text-muted">
                  Track your vendor requests and confirmations.
                </p>
              </div>
              <Link
                to="/dashboard/bookings"
                className="inline-flex items-center gap-1 text-sm font-medium text-burgundy hover:underline"
              >
                View All <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {!data.recentBookings || data.recentBookings.length === 0 ? (
              <div className="rounded-2xl border border-border bg-ivory/60 px-6 py-8 text-center">
                <p className="text-sm text-muted">
                  You haven’t requested any vendors yet. Discover trusted venues, photographers, and artists for your big day.
                </p>
                <Link to="/vendors" className="btn-secondary mt-4 inline-flex text-xs">
                  Explore Vendors
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {data.recentBookings.slice(0, 4).map((b) => (
                  <div
                    key={b._id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-ivory/50 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-charcoal">
                        {b.vendorId?.businessName || 'Wedding Vendor'}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {b.packageSnapshot?.title} • {b.dateKey} • {formatINR(b.totalAmount)}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}
