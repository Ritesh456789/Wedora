import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Calendar, Clock, MapPin, Pencil, Trash2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import Modal from '../../components/common/Modal';
import api from '../../services/api';
import { EVENT_TYPES, formatDate } from '../../utils/formatters';

export default function EventsSchedulePage() {
  const [events, setEvents] = useState([]);
  const [viewMode, setViewMode] = useState('timeline');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '',
    eventType: 'Haldi',
    date: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
    startTime: '10:30',
    endTime: '14:00',
    location: '',
    dressCode: '',
    description: '',
    isPublicOnInvite: true,
  });

  const loadEvents = async () => {
    try {
      const res = await api.get('/events');
      setEvents(res.data.data.events || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load events');
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: '',
      eventType: 'Haldi',
      date: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
      startTime: '10:30',
      endTime: '14:00',
      location: '',
      dressCode: '',
      description: '',
      isPublicOnInvite: true,
    });
    setModalOpen(true);
  };

  const openEdit = (ev) => {
    setEditing(ev);
    setForm({
      title: ev.title,
      eventType: ev.eventType,
      date: ev.date?.slice(0, 10) || '',
      startTime: ev.startTime || '18:00',
      endTime: ev.endTime || '23:00',
      location: ev.location || '',
      dressCode: ev.dressCode || '',
      description: ev.description || '',
      isPublicOnInvite: ev.isPublicOnInvite !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.patch(`/events/${editing._id}`, form);
        toast.success('Event updated');
      } else {
        await api.post('/events', form);
        toast.success('Event scheduled');
      }
      setModalOpen(false);
      loadEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save event');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/events/${id}`);
      toast.success('Event removed');
      loadEvents();
    } catch (_err) {
      toast.error('Failed to delete event');
    }
  };

  // Group events by date for calendar-style view
  const groupedByDate = events.reduce((acc, ev) => {
    const key = ev.date ? ev.date.slice(0, 10) : 'TBD';
    acc[key] = acc[key] || [];
    acc[key].push(ev);
    return acc;
  }, {});

  return (
    <DashboardLayout title="Events & Wedding Schedule" navItems={COUPLE_NAV_ITEMS}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
                viewMode === 'timeline' ? 'bg-gold text-white' : 'text-muted'
              }`}
            >
              Chronological Timeline
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
                viewMode === 'calendar' ? 'bg-gold text-white' : 'text-muted'
              }`}
            >
              Date Calendar Grid
            </button>
          </div>

          <button type="button" onClick={openAdd} className="btn-primary text-xs">
            <Plus className="h-4 w-4" />
            Add Function
          </button>
        </div>

        {events.length === 0 ? (
          <div className="card-luxury p-8 text-center text-sm text-muted">
            No wedding functions created yet. Add Haldi, Mehendi, Sangeet, Wedding, and Reception.
          </div>
        ) : viewMode === 'timeline' ? (
          <div className="space-y-4">
            {events.map((ev) => (
              <div
                key={ev._id}
                className="card-luxury flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-champagne px-3 py-0.5 text-xs font-semibold text-gold-dark">
                      {ev.eventType}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(ev.date)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      <Clock className="h-3.5 w-3.5" />
                      {ev.startTime} – {ev.endTime}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-charcoal">{ev.title}</h3>
                  {ev.location && (
                    <p className="inline-flex items-center gap-1 text-xs text-muted">
                      <MapPin className="h-3.5 w-3.5 text-gold-dark" />
                      {ev.location}
                    </p>
                  )}
                  {ev.description && <p className="text-sm text-muted">{ev.description}</p>}
                  {ev.dressCode && (
                    <p className="text-xs font-medium text-burgundy">Dress Code: {ev.dressCode}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => openEdit(ev)}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ev._id)}
                    className="btn-secondary px-3 py-2 text-xs text-burgundy"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Object.entries(groupedByDate).map(([dateKey, dayEvents]) => (
              <div key={dateKey} className="card-luxury p-5">
                <div className="border-b border-border pb-3">
                  <p className="text-xs uppercase tracking-wider text-gold-dark">Wedding Day</p>
                  <h3 className="font-serif text-lg font-semibold text-charcoal">
                    {formatDate(dateKey)}
                  </h3>
                </div>
                <div className="mt-4 space-y-3">
                  {dayEvents.map((ev) => (
                    <div key={ev._id} className="rounded-xl bg-ivory p-3">
                      <p className="text-xs font-semibold text-burgundy">
                        {ev.startTime} • {ev.eventType}
                      </p>
                      <p className="font-medium text-charcoal">{ev.title}</p>
                      <p className="text-xs text-muted">{ev.location}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Wedding Event' : 'Schedule Wedding Function'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Event Title
              </label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Sunlit Marigold Haldi"
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Function Type
              </label>
              <select
                value={form.eventType}
                onChange={(e) => setForm({ ...form, eventType: e.target.value })}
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
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Date</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Start</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase text-charcoal">End</label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="input-luxury"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Location</label>
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Poolside Courtyard, Taj Aravalli"
              className="input-luxury"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Dress Code</label>
            <input
              value={form.dressCode}
              onChange={(e) => setForm({ ...form, dressCode: e.target.value })}
              placeholder="Mustard Yellow & Ivory"
              className="input-luxury"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-luxury min-h-[80px]"
            />
          </div>

          <button type="submit" className="btn-primary w-full">
            {editing ? 'Update Event' : 'Save Event'}
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
