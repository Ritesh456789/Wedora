import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Copy, ExternalLink, Upload, Trash2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import SafeImage from '../../components/common/SafeImage';
import api from '../../services/api';

export default function InvitationBuilderPage() {
  const [invitation, setInvitation] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadInvite = async () => {
    try {
      const res = await api.get('/invitations/me');
      setInvitation(res.data.data.invitation);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Create your wedding profile first');
    }
  };

  useEffect(() => {
    loadInvite();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!invitation) return;
    setSaving(true);
    try {
      const res = await api.put('/invitations/me', {
        template: invitation.template,
        headline: invitation.headline,
        story: invitation.story,
        venueAddress: invitation.venueAddress,
        googleMapsUrl: invitation.googleMapsUrl,
        dressCode: invitation.dressCode,
        isPublished: invitation.isPublished,
        allowPublicRsvp: invitation.allowPublicRsvp,
      });
      setInvitation(res.data.data.invitation);
      toast.success('Digital wedding invitation published!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save invitation');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await api.post('/invitations/me/photos', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setInvitation((prev) => ({ ...prev, couplePhotos: res.data.data.couplePhotos }));
      toast.success('Photo uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Photo upload failed');
    }
  };

  const handleRemovePhoto = async (photoId) => {
    try {
      const res = await api.delete(`/invitations/me/photos/${photoId}`);
      setInvitation((prev) => ({ ...prev, couplePhotos: res.data.data.couplePhotos }));
      toast.success('Photo removed');
    } catch (_err) {
      toast.error('Failed to remove photo');
    }
  };

  const shareUrl = invitation ? `${window.location.origin}/wedding/${invitation.slug}` : '';

  const copyUrl = () => {
    if (!shareUrl) return;
    navigator.clipboard?.writeText(shareUrl);
    toast.success('Shareable invitation URL copied!');
  };

  return (
    <DashboardLayout title="Digital Wedding Invitation" navItems={COUPLE_NAV_ITEMS}>
      {!invitation ? (
        <div className="card-luxury p-8 text-center text-sm text-muted">
          Create your Wedding Profile first to unlock your digital invitation site.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSave} className="card-luxury space-y-4 p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-champagne/60 p-3.5">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Shareable Public URL
                </p>
                <p className="truncate text-sm font-medium text-charcoal">{shareUrl}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={copyUrl} className="btn-secondary px-3 py-1.5 text-xs">
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
                <Link
                  to={`/wedding/${invitation.slug}`}
                  target="_blank"
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Invitation Template
                </label>
                <select
                  value={invitation.template}
                  onChange={(e) => setInvitation({ ...invitation, template: e.target.value })}
                  className="input-luxury"
                >
                  <option value="RoyalIvory">Royal Ivory & Gold</option>
                  <option value="BlushFloral">Soft Blush Floral</option>
                  <option value="HeritageGold">Heritage Burgundy & Gold</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Dress Code
                </label>
                <input
                  value={invitation.dressCode || ''}
                  onChange={(e) => setInvitation({ ...invitation, dressCode: e.target.value })}
                  className="input-luxury"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Invitation Headline
              </label>
              <input
                value={invitation.headline || ''}
                onChange={(e) => setInvitation({ ...invitation, headline: e.target.value })}
                className="input-luxury"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Our Wedding Story
              </label>
              <textarea
                rows={4}
                value={invitation.story || ''}
                onChange={(e) => setInvitation({ ...invitation, story: e.target.value })}
                className="input-luxury min-h-[100px]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Venue Address
                </label>
                <input
                  value={invitation.venueAddress || ''}
                  onChange={(e) => setInvitation({ ...invitation, venueAddress: e.target.value })}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                  Google Maps Link
                </label>
                <input
                  value={invitation.googleMapsUrl || ''}
                  onChange={(e) => setInvitation({ ...invitation, googleMapsUrl: e.target.value })}
                  placeholder="https://maps.google.com/?q=..."
                  className="input-luxury"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={invitation.isPublished}
                  onChange={(e) => setInvitation({ ...invitation, isPublished: e.target.checked })}
                  className="h-4 w-4 accent-gold"
                />
                Published publicly
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={invitation.allowPublicRsvp}
                  onChange={(e) => setInvitation({ ...invitation, allowPublicRsvp: e.target.checked })}
                  className="h-4 w-4 accent-gold"
                />
                Accept public RSVPs
              </label>
            </div>

            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Invitation'}
            </button>
          </form>

          <div className="card-luxury p-6 lg:col-span-5">
            <h3 className="font-serif text-lg font-semibold text-charcoal">Couple Gallery</h3>
            <p className="mt-1 text-xs text-muted">
              Photos displayed on your public wedding invitation page.
            </p>
            <label className="btn-secondary mt-4 w-full cursor-pointer">
              <Upload className="h-4 w-4" />
              Upload Couple Photo
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {(invitation.couplePhotos || []).map((photo) => (
                <div key={photo._id} className="group relative overflow-hidden rounded-xl border border-border">
                  <SafeImage src={photo.url} alt="Couple" className="aspect-square w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(photo._id)}
                    aria-label="Remove photo"
                    className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-burgundy shadow"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
