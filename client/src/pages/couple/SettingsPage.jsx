import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import api from '../../services/api';
import { setUser } from '../../store/authSlice';

export default function SettingsPage() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch('/auth/me', { name, phone });
      dispatch(setUser(res.data.data.user));
      toast.success('Account settings updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Account Settings" navItems={COUPLE_NAV_ITEMS}>
      <div className="card-luxury max-w-xl p-6">
        <h2 className="font-serif text-xl font-semibold text-charcoal">Profile Settings</h2>
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input-luxury" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Email</label>
            <input disabled value={user?.email || ''} className="input-luxury bg-champagne/40" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-luxury" />
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
