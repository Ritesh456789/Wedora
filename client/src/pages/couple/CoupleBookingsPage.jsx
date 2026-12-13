import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CreditCard, Star, CheckCircle2, XCircle } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import api from '../../services/api';
import { formatINR } from '../../utils/formatters';

export default function CoupleBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [payModal, setPayModal] = useState(null);
  const [paymentType, setPaymentType] = useState('ADVANCE');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paying, setPaying] = useState(false);

  const [reviewModal, setReviewModal] = useState(null);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [bRes, pRes] = await Promise.all([api.get('/bookings'), api.get('/payments')]);
      setBookings(bRes.data.data.bookings || []);
      setPayments(pRes.data.data.payments || []);
    } catch (_err) {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      toast.success(`Booking ${status.toLowerCase()}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleSimulatedPayment = async (e) => {
    e.preventDefault();
    if (!payModal) return;
    setPaying(true);
    try {
      const initRes = await api.post('/payments/initiate', {
        bookingId: payModal._id,
        paymentType,
        method: paymentMethod,
      });
      const payment = initRes.data.data.payment;

      await api.post('/payments/confirm-simulated', {
        paymentId: payment._id,
        simulateOutcome: 'SUCCESS',
      });

      toast.success('Payment confirmed and recorded!');
      setPayModal(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    try {
      await api.post('/reviews', {
        bookingId: reviewModal._id,
        rating: Number(rating),
        title: reviewTitle,
        comment: reviewComment,
      });
      toast.success('Thank you! Verified review submitted.');
      setReviewModal(null);
      setReviewTitle('');
      setReviewComment('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review');
    }
  };

  return (
    <DashboardLayout title="My Vendor Bookings" navItems={COUPLE_NAV_ITEMS}>
      <div className="space-y-8">
        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-champagne" />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No Vendor Bookings Yet"
            description="Explore curated Indian venues, photographers, and decorators to send your first booking request."
            action={
              <Link to="/vendors" className="btn-primary">
                Explore Marketplace
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => {
              const due = Math.max(0, b.totalAmount - (b.paidAmount || 0));
              return (
                <div
                  key={b._id}
                  className="card-luxury flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-gold-dark">{b.bookingCode}</span>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} />
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-charcoal">
                      {b.vendorId?.businessName || 'Vendor'}
                    </h3>
                    <p className="text-sm text-muted">
                      {b.packageSnapshot?.title} • {b.eventFunction} on{' '}
                      <span className="font-medium text-charcoal">{b.dateKey}</span>
                    </p>
                    <p className="text-xs text-muted">
                      Total: <strong className="text-charcoal">{formatINR(b.totalAmount)}</strong> • Paid:{' '}
                      <strong className="text-emerald-700">{formatINR(b.paidAmount)}</strong> • Balance:{' '}
                      <strong className="text-burgundy">{formatINR(due)}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {b.status === 'ACCEPTED' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(b._id, 'CONFIRMED')}
                        className="btn-primary px-4 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm Booking
                      </button>
                    )}

                    {['ACCEPTED', 'CONFIRMED'].includes(b.status) && due > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayModal(b);
                          setPaymentType(b.paidAmount > 0 ? 'BALANCE' : 'ADVANCE');
                        }}
                        className="btn-burgundy px-4 py-2 text-xs"
                      >
                        <CreditCard className="h-4 w-4" />
                        Pay Now
                      </button>
                    )}

                    {b.status === 'COMPLETED' && (
                      <button
                        type="button"
                        onClick={() => setReviewModal(b)}
                        className="btn-secondary px-4 py-2 text-xs"
                      >
                        <Star className="h-4 w-4 text-gold" />
                        Leave Review
                      </button>
                    )}

                    {['PENDING', 'ACCEPTED', 'CONFIRMED'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(b._id, 'CANCELLED')}
                        className="btn-secondary px-3 py-2 text-xs text-burgundy"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Payment History */}
        <section className="card-luxury p-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">
            Payment Transactions ({payments.length})
          </h2>
          {payments.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No payments recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="py-2 pr-4">Reference</th>
                    <th className="py-2 pr-4">Vendor</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Method</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {payments.map((p) => (
                    <tr key={p._id}>
                      <td className="py-3 pr-4 font-mono text-xs">{p.transactionRef}</td>
                      <td className="py-3 pr-4">{p.vendorId?.businessName || '—'}</td>
                      <td className="py-3 pr-4 text-xs">{p.paymentType}</td>
                      <td className="py-3 pr-4 text-xs">{p.method}</td>
                      <td className="py-3 pr-4 font-semibold">{formatINR(p.amount)}</td>
                      <td className="py-3">
                        <StatusBadge status={p.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Payment Modal */}
      <Modal
        isOpen={Boolean(payModal)}
        onClose={() => setPayModal(null)}
        title="Booking Payment (Simulated Gateway)"
      >
        {payModal && (
          <form onSubmit={handleSimulatedPayment} className="space-y-4">
            <div className="rounded-xl bg-champagne/60 p-4 text-sm">
              <p className="font-semibold text-charcoal">{payModal.vendorId?.businessName}</p>
              <p className="text-xs text-muted">Booking {payModal.bookingCode}</p>
              <p className="mt-2 font-serif text-xl font-semibold text-burgundy">
                {paymentType === 'ADVANCE'
                  ? formatINR(Math.min(payModal.totalAmount - (payModal.paidAmount || 0), payModal.advanceAmount))
                  : formatINR(Math.max(0, payModal.totalAmount - (payModal.paidAmount || 0)))}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Payment Option
              </label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value)}
                className="input-luxury"
              >
                {payModal.paidAmount === 0 && (
                  <option value="ADVANCE">Pay 25% Booking Advance</option>
                )}
                <option value="BALANCE">Pay Remaining Balance</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="input-luxury"
              >
                <option value="UPI">UPI (GPay / PhonePe)</option>
                <option value="CARD">Credit / Debit Card</option>
                <option value="NETBANKING">NetBanking</option>
                <option value="SIMULATED_GATEWAY">Simulated Razorpay Test</option>
              </select>
            </div>

            <button type="submit" disabled={paying} className="btn-primary w-full">
              {paying ? 'Processing...' : 'Confirm & Pay'}
            </button>
          </form>
        )}
      </Modal>

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={`Review ${reviewModal?.vendorId?.businessName || ''}`}
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Rating (1 to 5 Stars)
            </label>
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="input-luxury"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} Star{r > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Headline
            </label>
            <input
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Exceeded every expectation"
              className="input-luxury"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Your Experience
            </label>
            <textarea
              rows={4}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share details about quality, punctuality, and team warmth..."
              className="input-luxury min-h-[100px]"
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            Submit Verified Review
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
