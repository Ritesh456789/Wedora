import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Calendar, MapPin, Heart, Clock, ExternalLink, CheckCircle2 } from 'lucide-react';
import SafeImage from '../components/common/SafeImage';
import api from '../services/api';
import { formatDate } from '../utils/formatters';

const TEMPLATE_THEMES = {
  RoyalIvory: 'bg-ivory text-charcoal',
  BlushFloral: 'bg-blush-soft text-charcoal',
  HeritageGold: 'bg-champagne/40 text-charcoal',
};

export default function PublicInvitationPage() {
  const { slug, token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [rsvp, setRsvp] = useState({
    fullName: '',
    email: '',
    phone: '',
    rsvpStatus: 'ACCEPTED',
    plusOnes: 0,
    mealPreference: 'Vegetarian',
    notes: '',
  });

  useEffect(() => {
    setLoading(true);
    if (token) {
      api
        .get(`/invitations/guest-rsvp/${token}`)
        .then((res) => {
          setData({ guestMode: true, ...res.data.data });
          setRsvp((prev) => ({
            ...prev,
            fullName: res.data.data.guest.fullName,
            rsvpStatus:
              res.data.data.guest.rsvpStatus === 'DECLINED' ? 'DECLINED' : 'ACCEPTED',
            plusOnes: res.data.data.guest.plusOnes || 0,
            mealPreference: res.data.data.guest.mealPreference || 'Vegetarian',
          }));
        })
        .catch(() => toast.error('Invalid RSVP invitation link'))
        .finally(() => setLoading(false));
    } else {
      api
        .get(`/invitations/public/${slug}`)
        .then((res) => setData(res.data.data))
        .catch(() => setData(null))
        .finally(() => setLoading(false));
    }
  }, [slug, token]);

  const handleRsvpSubmit = async (e) => {
    e.preventDefault();
    try {
      if (token) {
        await api.post(`/invitations/guest-rsvp/${token}`, {
          rsvpStatus: rsvp.rsvpStatus,
          plusOnes: Number(rsvp.plusOnes),
          mealPreference: rsvp.mealPreference,
          notes: rsvp.notes,
        });
      } else {
        await api.post(`/invitations/public/${slug}/rsvp`, {
          ...rsvp,
          plusOnes: Number(rsvp.plusOnes),
        });
      }
      setSubmitted(true);
      toast.success('Thank you! Your RSVP has been confirmed.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit RSVP');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-gold border-t-transparent" />
      </div>
    );
  }

  if (!data?.wedding) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 text-center">
        <h1 className="font-serif text-3xl font-semibold text-charcoal">Invitation Not Found</h1>
        <p className="mt-2 text-sm text-muted">This wedding page may be private or unpublished.</p>
        <Link to="/" className="btn-primary mt-6">
          Visit Wedora
        </Link>
      </div>
    );
  }

  const { wedding, invitation, events = [] } = data;
  const bgClass = TEMPLATE_THEMES[invitation?.template] || TEMPLATE_THEMES.RoyalIvory;

  return (
    <div className={`min-h-screen ${bgClass}`}>
      {/* Header Banner */}
      <header className="border-b border-border bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-serif text-lg font-semibold text-charcoal">
            <Heart className="h-4 w-4 fill-burgundy text-burgundy" />
            Wedora
          </Link>
          <span className="text-xs uppercase tracking-widest text-gold-dark">
            Wedding Celebration
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero Invitation Card */}
        <section className="card-luxury overflow-hidden text-center">
          <div className="relative h-64 w-full bg-champagne sm:h-96">
            <SafeImage
              src={
                invitation?.couplePhotos?.[0]?.url ||
                wedding.coverImage?.url ||
                '/images/couple-hero.png'
              }
              alt={`${wedding.partnerOneName} & ${wedding.partnerTwoName}`}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Save The Date
            </p>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-charcoal sm:text-5xl">
              {wedding.partnerOneName} & {wedding.partnerTwoName}
            </h1>
            {invitation?.headline && (
              <p className="mx-auto mt-3 max-w-xl text-sm text-muted sm:text-base">
                {invitation.headline}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-sm font-medium text-charcoal">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-gold-dark" />
                {formatDate(wedding.weddingDate)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-gold-dark" />
                {invitation?.venueAddress || `${wedding.venueName || ''} ${wedding.city}`}
              </span>
            </div>

            {invitation?.googleMapsUrl && (
              <a
                href={invitation.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary mt-5 inline-flex text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Venue on Google Maps
              </a>
            )}
          </div>
        </section>

        {/* Story */}
        {invitation?.story && (
          <section className="card-luxury mt-8 p-6 text-center sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-charcoal">Our Story</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {invitation.story}
            </p>
            {invitation.dressCode && (
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-burgundy">
                Dress Code: {invitation.dressCode}
              </p>
            )}
          </section>
        )}

        {/* Events Schedule */}
        {events.length > 0 && (
          <section className="mt-8">
            <h2 className="text-center font-serif text-2xl font-semibold text-charcoal">
              Wedding Events & Schedule
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {events.map((ev) => (
                <div key={ev._id} className="card-luxury p-5">
                  <span className="rounded-full bg-champagne px-2.5 py-0.5 text-xs font-semibold text-gold-dark">
                    {ev.eventType}
                  </span>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-charcoal">{ev.title}</h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDate(ev.date)} • {ev.startTime} – {ev.endTime}
                  </p>
                  {ev.location && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <MapPin className="h-3.5 w-3.5" />
                      {ev.location}
                    </p>
                  )}
                  {ev.description && <p className="mt-2 text-xs text-muted">{ev.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* RSVP Form */}
        {(invitation?.allowPublicRsvp !== false || token) && (
          <section className="card-luxury mt-8 p-6 sm:p-8">
            <h2 className="text-center font-serif text-2xl font-semibold text-charcoal">
              Kindly Respond (RSVP)
            </h2>
            {submitted ? (
              <div className="mt-6 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                <p className="mt-3 font-medium text-charcoal">
                  Your RSVP ({rsvp.rsvpStatus}) has been received!
                </p>
              </div>
            ) : (
              <form onSubmit={handleRsvpSubmit} className="mx-auto mt-6 max-w-lg space-y-4">
                {!token && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                        Your Full Name
                      </label>
                      <input
                        required
                        value={rsvp.fullName}
                        onChange={(e) => setRsvp({ ...rsvp, fullName: e.target.value })}
                        className="input-luxury"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="email"
                        placeholder="Email (optional)"
                        value={rsvp.email}
                        onChange={(e) => setRsvp({ ...rsvp, email: e.target.value })}
                        className="input-luxury"
                      />
                      <input
                        placeholder="Phone (optional)"
                        value={rsvp.phone}
                        onChange={(e) => setRsvp({ ...rsvp, phone: e.target.value })}
                        className="input-luxury"
                      />
                    </div>
                  </>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                      Attendance
                    </label>
                    <select
                      value={rsvp.rsvpStatus}
                      onChange={(e) => setRsvp({ ...rsvp, rsvpStatus: e.target.value })}
                      className="input-luxury"
                    >
                      <option value="ACCEPTED">Joyfully Accepts</option>
                      <option value="DECLINED">Regretfully Declines</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                      Additional Guests
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={rsvp.plusOnes}
                      onChange={(e) => setRsvp({ ...rsvp, plusOnes: e.target.value })}
                      className="input-luxury"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                      Meal Preference
                    </label>
                    <select
                      value={rsvp.mealPreference}
                      onChange={(e) => setRsvp({ ...rsvp, mealPreference: e.target.value })}
                      className="input-luxury"
                    >
                      <option value="Vegetarian">Vegetarian</option>
                      <option value="Jain">Jain</option>
                      <option value="Non-Vegetarian">Non-Vegetarian</option>
                      <option value="Vegan">Vegan</option>
                      <option value="No Preference">No Preference</option>
                    </select>
                  </div>
                </div>

                <textarea
                  rows={2}
                  placeholder="Wishes or dietary notes for the couple..."
                  value={rsvp.notes}
                  onChange={(e) => setRsvp({ ...rsvp, notes: e.target.value })}
                  className="input-luxury min-h-[70px]"
                />

                <button type="submit" className="btn-primary w-full">
                  Confirm RSVP
                </button>
              </form>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
