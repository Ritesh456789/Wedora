import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Upload, Search, Copy, Trash2, Pencil } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import api from '../../services/api';

const GROUPS = ['Bride Family', 'Groom Family', 'Friends', 'Colleagues', 'VIP', 'Other'];
const MEALS = ['Vegetarian', 'Jain', 'Non-Vegetarian', 'Vegan', 'No Preference'];

export default function GuestManagementPage() {
  const [guests, setGuests] = useState([]);
  const [summary, setSummary] = useState({ total: 0, accepted: 0, pending: 0, declined: 0, headcount: 0 });
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    group: 'Friends',
    side: 'Both',
    rsvpStatus: 'PENDING',
    plusOnes: 0,
    mealPreference: 'Vegetarian',
  });

  const loadGuests = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (q) params.set('q', q);
      if (group) params.set('group', group);
      if (rsvpStatus) params.set('rsvpStatus', rsvpStatus);
      const res = await api.get(`/guests?${params.toString()}`);
      setGuests(res.data.data.guests || []);
      setSummary(res.data.data.summary || { total: 0, accepted: 0, pending: 0, declined: 0, headcount: 0 });
      setMeta(res.data.meta || { page: 1, totalPages: 1 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load guests');
    }
  }, [q, group, rsvpStatus, page]);

  useEffect(() => {
    loadGuests();
  }, [loadGuests]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      fullName: '',
      email: '',
      phone: '',
      group: 'Friends',
      side: 'Both',
      rsvpStatus: 'PENDING',
      plusOnes: 0,
      mealPreference: 'Vegetarian',
    });
    setModalOpen(true);
  };

  const openEdit = (g) => {
    setEditing(g);
    setForm({
      fullName: g.fullName,
      email: g.email || '',
      phone: g.phone || '',
      group: g.group || 'Friends',
      side: g.side || 'Both',
      rsvpStatus: g.rsvpStatus || 'PENDING',
      plusOnes: g.plusOnes || 0,
      mealPreference: g.mealPreference || 'Vegetarian',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.patch(`/guests/${editing._id}`, { ...form, plusOnes: Number(form.plusOnes) });
        toast.success('Guest updated');
      } else {
        await api.post('/guests', { ...form, plusOnes: Number(form.plusOnes) });
        toast.success('Guest added');
      }
      setModalOpen(false);
      loadGuests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save guest');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/guests/${id}`);
      toast.success('Guest removed');
      loadGuests();
    } catch (_err) {
      toast.error('Could not delete guest');
    }
  };

  const handleCsvImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await api.post('/guests/import-csv', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message || 'CSV guests imported!');
      loadGuests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'CSV import failed');
    } finally {
      e.target.value = '';
    }
  };

  const copyRsvpLink = (token) => {
    const url = `${window.location.origin}/rsvp/${token}`;
    navigator.clipboard?.writeText(url);
    toast.success('Unique RSVP link copied!');
  };

  return (
    <DashboardLayout title="Guest List & RSVPs" navItems={COUPLE_NAV_ITEMS}>
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="card-luxury p-4">
            <span className="text-xs uppercase text-muted">Total Invited</span>
            <p className="mt-1 font-serif text-2xl font-semibold">{summary.total}</p>
          </div>
          <div className="card-luxury p-4">
            <span className="text-xs uppercase text-muted">Confirmed</span>
            <p className="mt-1 font-serif text-2xl font-semibold text-emerald-700">{summary.accepted}</p>
          </div>
          <div className="card-luxury p-4">
            <span className="text-xs uppercase text-muted">Pending</span>
            <p className="mt-1 font-serif text-2xl font-semibold text-amber-700">{summary.pending}</p>
          </div>
          <div className="card-luxury p-4">
            <span className="text-xs uppercase text-muted">Confirmed Headcount</span>
            <p className="mt-1 font-serif text-2xl font-semibold text-burgundy">{summary.headcount}</p>
          </div>
        </div>

        {/* Controls */}
        <div className="card-luxury flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Search guest name, email, phone..."
                className="input-luxury pl-9"
              />
            </div>
            <select
              value={group}
              onChange={(e) => {
                setGroup(e.target.value);
                setPage(1);
              }}
              className="input-luxury sm:w-40"
            >
              <option value="">All Groups</option>
              {GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              value={rsvpStatus}
              onChange={(e) => {
                setRsvpStatus(e.target.value);
                setPage(1);
              }}
              className="input-luxury sm:w-36"
            >
              <option value="">All RSVPs</option>
              <option value="PENDING">Pending</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="DECLINED">Declined</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="btn-secondary cursor-pointer px-4 py-2 text-xs">
              <Upload className="h-4 w-4" />
              Import CSV
              <input type="file" accept=".csv" onChange={handleCsvImport} className="hidden" />
            </label>
            <button type="button" onClick={openAdd} className="btn-primary px-4 py-2 text-xs">
              <Plus className="h-4 w-4" />
              Add Guest
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="card-luxury p-4 sm:p-5">
          {guests.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No guests found. Add guests individually or upload a CSV with columns: fullName, email, phone, group, mealPreference.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="py-2 pr-4">Guest</th>
                    <th className="py-2 pr-4">Group / Side</th>
                    <th className="py-2 pr-4">Meal</th>
                    <th className="py-2 pr-4">+1s</th>
                    <th className="py-2 pr-4">RSVP</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {guests.map((g) => (
                    <tr key={g._id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-charcoal">{g.fullName}</p>
                        <p className="text-xs text-muted">{g.email || g.phone || '—'}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {g.group} • {g.side}
                      </td>
                      <td className="py-3 pr-4 text-xs">{g.mealPreference}</td>
                      <td className="py-3 pr-4 text-xs">{g.plusOnes}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={g.rsvpStatus} />
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => copyRsvpLink(g.rsvpToken)}
                            title="Copy unique RSVP link"
                            className="rounded-lg p-1.5 text-muted hover:bg-champagne hover:text-charcoal"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(g)}
                            title="Edit guest"
                            className="rounded-lg p-1.5 text-muted hover:bg-champagne hover:text-charcoal"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(g._id)}
                            title="Delete guest"
                            className="rounded-lg p-1.5 text-muted hover:bg-blush-soft hover:text-burgundy"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {meta.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Prev
              </button>
              <span className="text-xs text-muted">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Guest' : 'Add Wedding Guest'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Full Name
            </label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="input-luxury"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Phone
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Group
              </label>
              <select
                value={form.group}
                onChange={(e) => setForm({ ...form, group: e.target.value })}
                className="input-luxury"
              >
                {GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Meal Preference
              </label>
              <select
                value={form.mealPreference}
                onChange={(e) => setForm({ ...form, mealPreference: e.target.value })}
                className="input-luxury"
              >
                {MEALS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                RSVP Status
              </label>
              <select
                value={form.rsvpStatus}
                onChange={(e) => setForm({ ...form, rsvpStatus: e.target.value })}
                className="input-luxury"
              >
                <option value="PENDING">PENDING</option>
                <option value="ACCEPTED">ACCEPTED</option>
                <option value="DECLINED">DECLINED</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Additional Guests (+1s)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                value={form.plusOnes}
                onChange={(e) => setForm({ ...form, plusOnes: e.target.value })}
                className="input-luxury"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary w-full">
            {editing ? 'Update Guest' : 'Save Guest'}
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
