import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'MEDIUM',
    eventId: '',
  });

  const loadTasks = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (eventFilter) params.set('eventId', eventFilter);
      const [tRes, eRes] = await Promise.all([
        api.get(`/tasks?${params.toString()}`),
        api.get('/events'),
      ]);
      setTasks(tRes.data.data.tasks || []);
      setEvents(eRes.data.data.events || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load tasks');
    }
  }, [statusFilter, eventFilter]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', {
        ...form,
        dueDate: form.dueDate || null,
        eventId: form.eventId || null,
      });
      toast.success('Task added');
      setModalOpen(false);
      setForm({ title: '', description: '', dueDate: '', priority: 'MEDIUM', eventId: '' });
      loadTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create task');
    }
  };

  const handleStatusChange = async (taskId, nextStatus) => {
    try {
      await api.patch(`/tasks/${taskId}`, { status: nextStatus });
      loadTasks();
    } catch (_err) {
      toast.error('Failed to update task status');
    }
  };

  const handleDelete = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      toast.success('Task deleted');
      loadTasks();
    } catch (_err) {
      toast.error('Failed to delete task');
    }
  };

  return (
    <DashboardLayout title="Wedding Tasks & Checklist" navItems={COUPLE_NAV_ITEMS}>
      <div className="space-y-6">
        <div className="card-luxury flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-luxury sm:w-44"
            >
              <option value="">All Statuses</option>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="input-luxury sm:w-48"
            >
              <option value="">All Events</option>
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-xs">
            <Plus className="h-4 w-4" />
            New Task
          </button>
        </div>

        <div className="space-y-3">
          {tasks.length === 0 ? (
            <div className="card-luxury p-8 text-center text-sm text-muted">
              No tasks match this filter.
            </div>
          ) : (
            tasks.map((task) => (
              <div
                key={task._id}
                className="card-luxury flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleStatusChange(
                        task._id,
                        task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED'
                      )
                    }
                    aria-label="Toggle task complete"
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                      task.status === 'COMPLETED'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-border bg-white text-transparent hover:border-gold'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <div>
                    <p
                      className={`font-medium ${
                        task.status === 'COMPLETED'
                          ? 'text-muted line-through'
                          : 'text-charcoal'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="mt-0.5 text-xs text-muted">{task.description}</p>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                      {task.dueDate && <span>Due: {formatDate(task.dueDate)}</span>}
                      {task.eventId && <span>• Event: {task.eventId.title}</span>}
                      {task.assignedTo && <span>• Assigned: {task.assignedTo.name}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                  <StatusBadge status={task.priority} />
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task._id, e.target.value)}
                    className="rounded-xl border border-border bg-ivory px-2.5 py-1.5 text-xs font-medium text-charcoal"
                  >
                    <option value="TODO">TODO</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete(task._id)}
                    className="rounded-lg p-1.5 text-muted hover:bg-blush-soft hover:text-burgundy"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Wedding Task">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Confirm bridal mehendi artist timing"
              className="input-luxury"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="input-luxury"
              >
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Deadline
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="input-luxury"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Link to Function (Optional)
            </label>
            <select
              value={form.eventId}
              onChange={(e) => setForm({ ...form, eventId: e.target.value })}
              className="input-luxury"
            >
              <option value="">General Wedding Task</option>
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-luxury min-h-[80px]"
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            Save Task
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
