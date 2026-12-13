import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  Calendar,
  CheckSquare,
  Heart,
  MapPin,
  Search,
  FolderOpen,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';

const PLANNER_NAV = [
  { to: '/planner/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/vendors', label: 'Vendor Directory', icon: Heart },
];

export default function PlannerDashboardPage() {
  const [data, setData] = useState({ projects: [], upcomingEvents: [], pendingTasks: [] });
  const [loading, setLoading] = useState(true);
  const [selectedWedding, setSelectedWedding] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/planner/dashboard');
      setData(res.data.data);
    } catch (_err) {
      toast.error('Failed to load planner workspace');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const openWeddingDetail = async (weddingId) => {
    try {
      const res = await api.get(`/planner/weddings/${weddingId}`);
      setSelectedWedding(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Access denied');
    }
  };

  const toggleTaskComplete = async (task) => {
    try {
      await api.patch(`/tasks/${task._id}?weddingId=${task.weddingId}`, {
        status: task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED',
      });
      toast.success('Task updated');
      loadDashboard();
      if (selectedWedding?.wedding?._id === task.weddingId) {
        openWeddingDetail(task.weddingId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update task');
    }
  };

  return (
    <DashboardLayout title="Planner Overview" navItems={PLANNER_NAV}>
      {loading ? (
        <div className="h-44 animate-pulse rounded-2xl bg-champagne" />
      ) : (
        <div className="space-y-8">
          {/* 3 Key Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Assigned Weddings</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-charcoal">
                {data.projects.length}
              </p>
            </div>
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Upcoming Events</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-charcoal">
                {data.upcomingEvents.length}
              </p>
            </div>
            <div className="card-luxury p-5">
              <span className="text-xs uppercase tracking-wider text-muted">Pending Tasks</span>
              <p className="mt-2 font-serif text-2xl font-semibold text-burgundy">
                {data.pendingTasks.length}
              </p>
            </div>
          </section>

          {/* Quick Actions */}
          <section>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
              Quick Actions
            </h3>
            <div className="flex flex-wrap gap-3">
              <Link to="/vendors" className="btn-primary px-4 text-xs sm:text-sm">
                <Search className="h-4 w-4" />
                Browse Vendors
              </Link>
              {data.projects[0]?.wedding?._id && (
                <button
                  type="button"
                  onClick={() => openWeddingDetail(data.projects[0].wedding._id)}
                  className="btn-secondary px-4 text-xs sm:text-sm"
                >
                  <FolderOpen className="h-4 w-4 text-gold-dark" />
                  Open Active Wedding
                </button>
              )}
            </div>
          </section>

          {/* Assigned Weddings */}
          <section>
            <h3 className="mb-4 font-serif text-lg font-semibold text-charcoal">
              Assigned Weddings
            </h3>
            {data.projects.length === 0 ? (
              <div className="card-luxury p-8 text-center">
                <p className="font-serif text-lg font-semibold text-charcoal">
                  No Assigned Weddings Yet
                </p>
                <p className="mt-1 text-sm text-muted">
                  Ask a couple to assign your planner email under My Wedding → Wedding Planner Access.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {data.projects.map((p) => (
                  <div key={p.assignmentId} className="card-luxury flex flex-col justify-between p-5">
                    <div>
                      <span className="text-xs font-semibold text-gold-dark">
                        {p.wedding.uniqueCode}
                      </span>
                      <h4 className="mt-1 font-serif text-xl font-semibold text-charcoal">
                        {p.wedding.partnerOneName} & {p.wedding.partnerTwoName}
                      </h4>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                        <MapPin className="h-3.5 w-3.5 text-gold-dark" />
                        {p.wedding.city} • {formatDate(p.wedding.weddingDate)}
                      </p>

                      <div className="mt-4">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted">Completion</span>
                          <span className="font-semibold text-charcoal">
                            {p.metrics.progressPercent}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-champagne">
                          <div
                            className="h-full rounded-full bg-gold"
                            style={{ width: `${p.metrics.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openWeddingDetail(p.wedding._id)}
                      className="btn-primary mt-5 w-full text-xs"
                    >
                      Open Workspace
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Relevant Pending Tasks & Upcoming Events */}
          {(data.pendingTasks.length > 0 || data.upcomingEvents.length > 0) && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="card-luxury p-6">
                <h3 className="mb-4 font-serif text-lg font-semibold text-charcoal">
                  Priority Tasks
                </h3>
                {data.pendingTasks.length === 0 ? (
                  <p className="text-sm text-muted">All tasks completed.</p>
                ) : (
                  <div className="space-y-3">
                    {data.pendingTasks.slice(0, 5).map((t) => (
                      <div
                        key={t._id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-ivory/50 p-3.5"
                      >
                        <span className="truncate text-sm font-medium text-charcoal">{t.title}</span>
                        <button
                          type="button"
                          onClick={() => toggleTaskComplete(t)}
                          className="shrink-0"
                        >
                          <StatusBadge status={t.status} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="card-luxury p-6">
                <h3 className="mb-4 font-serif text-lg font-semibold text-charcoal">
                  Upcoming Functions
                </h3>
                {data.upcomingEvents.length === 0 ? (
                  <p className="text-sm text-muted">No upcoming events.</p>
                ) : (
                  <div className="space-y-3">
                    {data.upcomingEvents.slice(0, 4).map((ev) => (
                      <div
                        key={ev._id}
                        className="rounded-xl border border-border bg-ivory/50 p-3.5"
                      >
                        <p className="font-medium text-charcoal">{ev.title}</p>
                        <p className="text-xs text-muted">
                          {formatDate(ev.date)} • {ev.startTime} • {ev.location}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Selected Wedding Detail Drawer/Panel */}
          {selectedWedding && (
            <section className="card-luxury space-y-5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-charcoal">
                    {selectedWedding.wedding.partnerOneName} &{' '}
                    {selectedWedding.wedding.partnerTwoName}
                  </h2>
                  <p className="text-xs text-muted">
                    Client: {selectedWedding.wedding.coupleUserId?.name} (
                    {selectedWedding.wedding.coupleUserId?.email})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWedding(null)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="mb-3 flex items-center gap-2 font-serif text-lg font-semibold">
                    <Calendar className="h-4 w-4 text-gold-dark" /> Schedule
                  </h3>
                  <div className="space-y-2.5">
                    {selectedWedding.events.map((ev) => (
                      <div key={ev._id} className="rounded-xl border border-border bg-ivory/60 p-3">
                        <p className="font-medium text-charcoal">{ev.title}</p>
                        <p className="text-xs text-muted">
                          {formatDate(ev.date)} • {ev.startTime} • {ev.location}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 flex items-center gap-2 font-serif text-lg font-semibold">
                    <CheckSquare className="h-4 w-4 text-gold-dark" /> Tasks
                  </h3>
                  <div className="space-y-2.5">
                    {selectedWedding.tasks.map((t) => (
                      <div
                        key={t._id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border p-3"
                      >
                        <span className="text-sm text-charcoal">{t.title}</span>
                        <button
                          type="button"
                          onClick={() => toggleTaskComplete(t)}
                          className="shrink-0"
                        >
                          <StatusBadge status={t.status} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
