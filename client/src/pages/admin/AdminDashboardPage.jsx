import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  CalendarCheck,
  MessageSquareWarning,
  Tags,
  ArrowRight,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import api from '../../services/api';
import { formatINR } from '../../utils/formatters';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/vendors', label: 'Vendor Verification', icon: ShieldCheck },
  { to: '/admin/users', label: 'Users & Roles', icon: Users },
  { to: '/admin/bookings', label: 'Bookings & Revenue', icon: CalendarCheck },
  { to: '/admin/reviews', label: 'Review Moderation', icon: MessageSquareWarning },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
];

export default function AdminDashboardPage({ section = 'overview' }) {
  const [metrics, setMetrics] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState({ name: '', description: '' });

  const loadSection = async () => {
    try {
      if (section === 'overview') {
        const [ovRes, pendRes] = await Promise.all([
          api.get('/admin/overview'),
          api.get('/admin/vendors?verificationStatus=PENDING'),
        ]);
        setMetrics(ovRes.data.data.metrics);
        setVendors(pendRes.data.data.vendors || []);
      } else if (section === 'vendors') {
        const res = await api.get('/admin/vendors');
        setVendors(res.data.data.vendors || []);
      } else if (section === 'users') {
        const res = await api.get('/admin/users');
        setUsers(res.data.data.users || []);
      } else if (section === 'bookings') {
        const res = await api.get('/admin/bookings');
        setBookings(res.data.data.bookings || []);
      } else if (section === 'reviews') {
        const res = await api.get('/admin/reviews');
        setReviews(res.data.data.reviews || []);
      } else if (section === 'categories') {
        const res = await api.get('/admin/categories');
        setCategories(res.data.data.categories || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Admin request failed');
    }
  };

  useEffect(() => {
    loadSection();
  }, [section]);

  const handleVerifyVendor = async (vendorId, status) => {
    try {
      await api.patch(`/admin/vendors/${vendorId}/verify`, { status });
      toast.success(`Vendor ${status.toLowerCase()}`);
      loadSection();
    } catch (_err) {
      toast.error('Verification action failed');
    }
  };

  const handleSuspendUser = async (userId, isSuspended) => {
    try {
      await api.patch(`/admin/users/${userId}/suspend`, { isSuspended });
      toast.success(isSuspended ? 'User suspended' : 'User reactivated');
      loadSection();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleModerateReview = async (reviewId, moderationStatus) => {
    try {
      await api.patch(`/admin/reviews/${reviewId}/moderate`, { moderationStatus });
      toast.success('Review updated');
      loadSection();
    } catch (_err) {
      toast.error('Moderation failed');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', newCat);
      toast.success('Category added');
      setNewCat({ name: '', description: '' });
      loadSection();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add category');
    }
  };

  return (
    <DashboardLayout title="Wedora Admin Control" navItems={ADMIN_NAV}>
      {section === 'overview' && metrics && (
        <div className="space-y-8">
          {/* 4 Essential Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Total Users</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-charcoal">
                {metrics.totalUsers}
              </p>
            </div>
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Pending Vendors</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-amber-700">
                {metrics.pendingVendors}
              </p>
              <p className="mt-1 text-xs text-muted">{metrics.verifiedVendors} verified</p>
            </div>
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Total Bookings</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-charcoal">
                {metrics.totalBookings}
              </p>
            </div>
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Transaction Volume</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-emerald-700">
                {formatINR(metrics.transactionVolume)}
              </p>
            </div>
          </section>

          {/* Quick Actions */}
          <section>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Link to="/admin/vendors" className="btn-primary justify-start px-4 text-xs sm:text-sm">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Verify Vendors
              </Link>
              <Link to="/admin/users" className="btn-secondary justify-start px-4 text-xs sm:text-sm">
                <Users className="h-4 w-4 shrink-0 text-gold-dark" />
                Manage Users
              </Link>
              <Link to="/admin/reviews" className="btn-secondary justify-start px-4 text-xs sm:text-sm">
                <MessageSquareWarning className="h-4 w-4 shrink-0 text-gold-dark" />
                Moderate Reviews
              </Link>
              <Link to="/admin/categories" className="btn-secondary justify-start px-4 text-xs sm:text-sm">
                <Tags className="h-4 w-4 shrink-0 text-gold-dark" />
                Categories
              </Link>
            </div>
          </section>

          {/* Pending Vendor Approvals */}
          <section className="card-luxury p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-charcoal">
                Pending Vendor Approvals
              </h3>
              <Link
                to="/admin/vendors"
                className="inline-flex items-center gap-1 text-xs font-medium text-burgundy hover:underline"
              >
                All vendors <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {vendors.length === 0 ? (
              <p className="text-sm text-muted">No pending vendor verification requests.</p>
            ) : (
              <div className="space-y-3">
                {vendors.slice(0, 5).map((v) => (
                  <div
                    key={v._id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-ivory/50 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-medium text-charcoal">{v.businessName}</p>
                      <p className="text-xs text-muted">
                        {v.category} • {v.city}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleVerifyVendor(v._id, 'APPROVED')}
                        className="btn-primary px-3.5 py-1.5 text-xs"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleVerifyVendor(v._id, 'REJECTED')}
                        className="btn-secondary px-3.5 py-1.5 text-xs text-burgundy"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {section === 'vendors' && (
        <div className="space-y-4">
          {vendors.map((v) => (
            <div
              key={v._id}
              className="card-luxury flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-serif text-lg font-semibold text-charcoal">{v.businessName}</h3>
                  <StatusBadge status={v.verificationStatus} />
                </div>
                <p className="text-xs text-muted">
                  {v.category} • {v.city} • Owner: {v.userId?.email}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleVerifyVendor(v._id, 'APPROVED')}
                  className="btn-primary px-3.5 py-2 text-xs"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleVerifyVendor(v._id, 'REJECTED')}
                  className="btn-secondary px-3.5 py-2 text-xs text-burgundy"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'users' && (
        <div className="card-luxury p-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="py-3 pr-4 font-medium">{u.name}</td>
                    <td className="py-3 pr-4 text-xs text-muted">{u.email}</td>
                    <td className="py-3 pr-4 text-xs">{u.role}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={u.isSuspended ? 'REJECTED' : 'APPROVED'} />
                    </td>
                    <td className="py-3">
                      {u.role !== 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => handleSuspendUser(u._id, !u.isSuspended)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          {u.isSuspended ? 'Reactivate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'bookings' && (
        <div className="card-luxury p-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted">
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Vendor</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 pr-4 font-mono text-xs">{b.bookingCode}</td>
                    <td className="py-3 pr-4">{b.vendorId?.businessName}</td>
                    <td className="py-3 pr-4 text-xs">{b.dateKey}</td>
                    <td className="py-3 pr-4 font-semibold">{formatINR(b.totalAmount)}</td>
                    <td className="py-3">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'reviews' && (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r._id} className="card-luxury flex flex-col justify-between gap-4 p-5 sm:flex-row">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-charcoal">{r.vendorId?.businessName}</span>
                  <StatusBadge status={r.moderationStatus} />
                </div>
                <p className="mt-1 text-sm text-muted">{r.comment}</p>
                {r.reportReason && (
                  <p className="mt-1 text-xs text-burgundy">Report reason: {r.reportReason}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleModerateReview(r._id, 'APPROVED')}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleModerateReview(r._id, 'HIDDEN')}
                  className="btn-secondary px-3 py-1.5 text-xs text-burgundy"
                >
                  Hide
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'categories' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddCategory} className="card-luxury space-y-4 p-6 lg:col-span-4">
            <h3 className="font-serif text-lg font-semibold">Add Category</h3>
            <input
              required
              placeholder="Category Name"
              value={newCat.name}
              onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
              className="input-luxury"
            />
            <textarea
              rows={3}
              placeholder="Description"
              value={newCat.description}
              onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
              className="input-luxury min-h-[80px]"
            />
            <button type="submit" className="btn-primary w-full">
              Create Category
            </button>
          </form>

          <div className="card-luxury p-6 lg:col-span-8">
            <h3 className="font-serif text-lg font-semibold">Platform Categories</h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {categories.map((c) => (
                <div key={c._id} className="rounded-xl border border-border p-3.5">
                  <p className="font-medium text-charcoal">{c.name}</p>
                  <p className="text-xs text-muted">{c.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
