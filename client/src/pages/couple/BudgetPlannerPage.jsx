import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Plus, Trash2, Pencil } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { COUPLE_NAV_ITEMS } from '../../features/wedding/coupleNav';
import Modal from '../../components/common/Modal';
import api from '../../services/api';
import { BUDGET_CATEGORIES, formatINR, formatDate } from '../../utils/formatters';

const CHART_COLORS = ['#B89155', '#6E2535', '#D8BFA1', '#8E6A4E', '#A44A58', '#4A433E'];

export default function BudgetPlannerPage() {
  const [budgetData, setBudgetData] = useState(null);
  const [totalInput, setTotalInput] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '',
    category: 'Venue',
    estimatedAmount: '',
    paidAmount: '',
    paymentMethod: 'UPI',
    vendorName: '',
  });

  const loadBudget = async () => {
    try {
      const res = await api.get('/budget');
      setBudgetData(res.data.data);
      setTotalInput(String(res.data.data.summary.totalBudget));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Create your wedding profile first');
    }
  };

  useEffect(() => {
    loadBudget();
  }, []);

  const handleUpdateTotal = async (e) => {
    e.preventDefault();
    try {
      await api.put('/budget', { totalBudget: Number(totalInput) });
      toast.success('Total budget updated');
      loadBudget();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update budget');
    }
  };

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: '',
      category: 'Venue',
      estimatedAmount: '',
      paidAmount: '',
      paymentMethod: 'UPI',
      vendorName: '',
    });
    setModalOpen(true);
  };

  const openEdit = (exp) => {
    setEditing(exp);
    setForm({
      title: exp.title,
      category: exp.category,
      estimatedAmount: String(exp.estimatedAmount || 0),
      paidAmount: String(exp.paidAmount || 0),
      paymentMethod: exp.paymentMethod || 'UPI',
      vendorName: exp.vendorName || '',
    });
    setModalOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      estimatedAmount: Number(form.estimatedAmount || 0),
      paidAmount: Number(form.paidAmount || 0),
    };
    try {
      if (editing) {
        await api.patch(`/budget/expenses/${editing._id}`, payload);
        toast.success('Expense updated');
      } else {
        await api.post('/budget/expenses', payload);
        toast.success('Expense added');
      }
      setModalOpen(false);
      loadBudget();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save expense');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/budget/expenses/${id}`);
      toast.success('Expense removed');
      loadBudget();
    } catch (err) {
      toast.error('Failed to delete expense');
    }
  };

  const summary = budgetData?.summary || {
    totalBudget: 0,
    totalPaid: 0,
    totalPending: 0,
    remainingBudget: 0,
    utilizationPercent: 0,
  };
  const breakdown = (budgetData?.categoryBreakdown || []).filter((c) => c.paid > 0 || c.estimated > 0);
  const expenses = budgetData?.expenses || [];

  return (
    <DashboardLayout title="Budget & Expense Planner" navItems={COUPLE_NAV_ITEMS}>
      <div className="space-y-6">
        {/* Top Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-luxury p-5">
            <span className="text-xs uppercase text-muted">Total Budget</span>
            <p className="mt-1 font-serif text-2xl font-semibold text-charcoal">
              {formatINR(summary.totalBudget)}
            </p>
          </div>
          <div className="card-luxury p-5">
            <span className="text-xs uppercase text-muted">Amount Paid</span>
            <p className="mt-1 font-serif text-2xl font-semibold text-emerald-700">
              {formatINR(summary.totalPaid)}
            </p>
          </div>
          <div className="card-luxury p-5">
            <span className="text-xs uppercase text-muted">Pending Dues</span>
            <p className="mt-1 font-serif text-2xl font-semibold text-burgundy">
              {formatINR(summary.totalPending)}
            </p>
          </div>
          <div className="card-luxury p-5">
            <span className="text-xs uppercase text-muted">Remaining Budget</span>
            <p className="mt-1 font-serif text-2xl font-semibold text-gold-dark">
              {formatINR(summary.remainingBudget)}
            </p>
          </div>
        </div>

        {/* Budget Target + Utilization Bar */}
        <div className="card-luxury flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center">
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-muted">Budget Utilization</span>
              <span className="text-charcoal">{summary.utilizationPercent}% used</span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-champagne">
              <div
                className="h-full rounded-full bg-gold transition-all"
                style={{ width: `${summary.utilizationPercent}%` }}
              />
            </div>
          </div>

          <form onSubmit={handleUpdateTotal} className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={0}
              value={totalInput}
              onChange={(e) => setTotalInput(e.target.value)}
              className="input-luxury w-40"
              aria-label="Total budget in INR"
            />
            <button type="submit" className="btn-secondary px-4 py-2">
              Update Target
            </button>
            <button type="button" onClick={openAdd} className="btn-primary px-4 py-2">
              <Plus className="h-4 w-4" />
              Add Expense
            </button>
          </form>
        </div>

        {/* Charts */}
        {breakdown.length > 0 && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card-luxury p-5">
              <h3 className="mb-4 font-serif text-lg font-semibold text-charcoal">
                Category Spend vs Estimate (INR)
              </h3>
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={breakdown}>
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Bar dataKey="estimated" name="Estimated" fill="#D8BFA1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="paid" name="Paid" fill="#B89155" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card-luxury p-5">
              <h3 className="mb-4 font-serif text-lg font-semibold text-charcoal">
                Paid Share by Category
              </h3>
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown.filter((b) => b.paid > 0)}
                      dataKey="paid"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={88}
                      label={({ category }) => category}
                    >
                      {breakdown.map((entry, idx) => (
                        <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatINR(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Expenses List */}
        <div className="card-luxury p-5">
          <h3 className="mb-4 font-serif text-lg font-semibold text-charcoal">
            Expense Ledger ({expenses.length})
          </h3>
          {expenses.length === 0 ? (
            <p className="text-sm text-muted">No expenses logged yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="py-2 pr-4">Expense</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Method</th>
                    <th className="py-2 pr-4">Estimated</th>
                    <th className="py-2 pr-4">Paid</th>
                    <th className="py-2 pr-4">Pending</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {expenses.map((exp) => (
                    <tr key={exp._id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-charcoal">{exp.title}</p>
                        <p className="text-xs text-muted">
                          {exp.vendorName || 'General'} • {formatDate(exp.expenseDate)}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs">{exp.category}</td>
                      <td className="py-3 pr-4 text-xs">{exp.paymentMethod}</td>
                      <td className="py-3 pr-4">{formatINR(exp.estimatedAmount)}</td>
                      <td className="py-3 pr-4 font-medium text-emerald-700">
                        {formatINR(exp.paidAmount)}
                      </td>
                      <td className="py-3 pr-4 font-medium text-burgundy">
                        {formatINR(exp.pendingAmount)}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(exp)}
                            className="rounded-lg p-1.5 text-muted hover:bg-champagne hover:text-charcoal"
                            aria-label="Edit expense"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(exp._id)}
                            className="rounded-lg p-1.5 text-muted hover:bg-blush-soft hover:text-burgundy"
                            aria-label="Delete expense"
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
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Expense' : 'Add Wedding Expense'}
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Title
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Mandap Florals Deposit"
              className="input-luxury"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-luxury"
              >
                {BUDGET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Payment Method
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className="input-luxury"
              >
                {['UPI', 'Bank Transfer', 'Card', 'Cash', 'Cheque', 'Other'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Estimated (INR)
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.estimatedAmount}
                onChange={(e) => setForm({ ...form, estimatedAmount: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
                Paid So Far (INR)
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.paidAmount}
                onChange={(e) => setForm({ ...form, paidAmount: e.target.value })}
                className="input-luxury"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase text-charcoal">
              Vendor / Payee
            </label>
            <input
              value={form.vendorName}
              onChange={(e) => setForm({ ...form, vendorName: e.target.value })}
              placeholder="Marigold & Ivory Decor Co."
              className="input-luxury"
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            {editing ? 'Update Expense' : 'Save Expense'}
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
