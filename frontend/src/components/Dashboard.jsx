import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './Navbar';
import MetricCards from './MetricCards';
import AnalyticsCharts from './AnalyticsCharts';
import ExpenseFilter from './ExpenseFilter';
import ExpenseTable from './ExpenseTable';
import ExpenseModal from './ExpenseModal';
import { expenseAPI, analyticsAPI, budgetAPI } from '../api';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { CheckCircle2 } from 'lucide-react';
import { formatCurrency } from '../utils/currency';

const INITIAL_FILTERS = {
  search: '',
  category: '',
  start_date: '',
  end_date: '',
  sort_by: 'date',
  sort_order: 'desc',
};

export default function Dashboard({ isDark, onToggleTheme }) {
  const [expenses, setExpenses] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [animationOrigin, setAnimationOrigin] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [budgets, setBudgets] = useState([]);
  const [budgetAmount, setBudgetAmount] = useState('');
  const [budgetSaving, setBudgetSaving] = useState(false);
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currentBudget = budgets.find((budget) => budget.month === currentMonth);

  useScrollReveal([expenses, analytics, loadingExpenses, loadingAnalytics]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Fetch expenses with filter parameters
  const fetchExpenses = useCallback(async () => {
    setLoadingExpenses(true);
    try {
      const cleanParams = {};
      if (filters.search) cleanParams.search = filters.search;
      if (filters.category) cleanParams.category = filters.category;
      if (filters.start_date) cleanParams.start_date = filters.start_date;
      if (filters.end_date) cleanParams.end_date = filters.end_date;
      cleanParams.sort_by = filters.sort_by;
      cleanParams.sort_order = filters.sort_order;

      const res = await expenseAPI.list(cleanParams);
      setExpenses(res.data);
    } catch (err) {
      console.error('Failed to load expenses', err);
    } finally {
      setLoadingExpenses(false);
    }
  }, [filters]);

  // Fetch analytics data
  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const cleanParams = {};
      if (filters.start_date) cleanParams.start_date = filters.start_date;
      if (filters.end_date) cleanParams.end_date = filters.end_date;

      const res = await analyticsAPI.get(cleanParams);
      setAnalytics(res.data);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [filters.start_date, filters.end_date]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const fetchBudgets = useCallback(async () => {
    try {
      const res = await budgetAPI.list();
      setBudgets(res.data);
      const thisMonth = res.data.find((budget) => budget.month === currentMonth);
      setBudgetAmount(thisMonth ? String(thisMonth.amount) : '');
    } catch (err) {
      console.error('Failed to load budgets', err);
    }
  }, [currentMonth]);

  useEffect(() => { fetchBudgets(); }, [fetchBudgets]);

  const saveBudget = async (event) => {
    event.preventDefault();
    const amount = Number(budgetAmount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    setBudgetSaving(true);
    try {
      await budgetAPI.set(currentMonth, amount);
      await fetchBudgets();
      showToast('Monthly budget saved');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to save budget');
    } finally {
      setBudgetSaving(false);
    }
  };

  const handleOpenAdd = (trigger) => {
    const rect = trigger?.getBoundingClientRect();
    setAnimationOrigin(rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null);
    setEditingExpense(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (expense) => {
    setAnimationOrigin(null);
    setEditingExpense(expense);
    setIsModalOpen(true);
  };

  const handleSubmitExpense = async (data) => {
    if (editingExpense) {
      await expenseAPI.update(editingExpense.id, data);
      showToast('Expense updated successfully');
    } else {
      await expenseAPI.create(data);
      showToast('Expense added successfully');
    }
    fetchExpenses();
    fetchAnalytics();
    fetchBudgets();
  };

  const handleDeleteExpense = async (id) => {
    try {
      await expenseAPI.delete(id);
      showToast('Expense deleted');
      fetchExpenses();
      fetchAnalytics();
      fetchBudgets();
    } catch (err) {
      alert('Failed to delete expense: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      <Navbar onOpenAddModal={handleOpenAdd} onExportSuccess={() => showToast('Export downloaded successfully')} isDark={isDark} onToggleTheme={onToggleTheme} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white text-sm font-semibold rounded-xl shadow-lg animate-in slide-in-from-bottom duration-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 drop-shadow-sm" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Welcome Header */}
        <div className="mb-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 reveal-on-scroll is-visible">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-tight">
              Expense Dashboard
            </h1>
            <p className="text-sm text-slate-600 font-medium mt-2 leading-relaxed">
              Track expenses and monthly spending in one place.
            </p>
          </div>
        </div>

        {/* Metric summary cards */}
        <MetricCards analytics={analytics} loading={loadingAnalytics} />

      <section className="glass-card p-6 sm:p-7 mb-8 reveal-on-scroll" aria-labelledby="budget-heading">
        <div className="flex flex-col lg:flex-row lg:items-center gap-5 justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div>
                <h2 id="budget-heading" className="font-extrabold text-slate-800">Monthly budget</h2>
                <p className="text-xs text-slate-500">{new Date(`${currentMonth}-01T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
              </div>
              {currentBudget && <span className="text-sm font-semibold text-slate-700">{formatCurrency(currentBudget.spent)} of {formatCurrency(currentBudget.amount)}</span>}
            </div>
            {currentBudget ? <>
              <div className="h-3 rounded-full bg-slate-200/80 overflow-hidden" role="progressbar" aria-label="Monthly budget spent" aria-valuenow={Math.min(currentBudget.percentage, 100)} aria-valuemin="0" aria-valuemax="100">
                <div className={`h-full rounded-full transition-all ${currentBudget.percentage >= 100 ? 'bg-rose-500' : currentBudget.percentage >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(currentBudget.percentage, 100)}%` }} />
              </div>
              <p className={`mt-2 text-xs font-semibold ${currentBudget.remaining < 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                {currentBudget.remaining >= 0 ? `${formatCurrency(currentBudget.remaining)} remaining (${currentBudget.percentage}% used)` : `${formatCurrency(Math.abs(currentBudget.remaining))} over budget (${currentBudget.percentage}% used)`}
              </p>
            </> : <p className="text-sm text-slate-500">Set a limit to compare this month’s spending against your plan.</p>}
          </div>
          <form onSubmit={saveBudget} className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-semibold text-slate-700">Budget amount (₹)
              <div className="mt-1 flex items-center glass-input rounded-xl px-3">
                <span className="text-slate-500">₹</span>
                <input type="number" min="0.01" step="0.01" required value={budgetAmount} onChange={(e) => setBudgetAmount(e.target.value)} className="w-32 bg-transparent border-0 px-2 py-2 text-sm outline-none" placeholder="0.00" />
              </div>
            </label>
            <button type="submit" disabled={budgetSaving || !budgetAmount} className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold disabled:opacity-50">{budgetSaving ? 'Saving…' : currentBudget ? 'Update' : 'Set budget'}</button>
          </form>
        </div>
      </section>

        {/* Charts: Monthly Trend + Category Doughnut */}
        <AnalyticsCharts analytics={analytics} loading={loadingAnalytics} isDark={isDark} />

        {/* Filters bar */}
        <ExpenseFilter
          filters={filters}
          setFilters={setFilters}
          onReset={handleResetFilters}
        />

        {/* Expenses List Table */}
        <ExpenseTable
          expenses={expenses}
          loading={loadingExpenses}
          onEdit={handleOpenEdit}
          onDelete={handleDeleteExpense}
        />
      </main>

      {/* Expense Modal (Add / Edit) */}
      <ExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitExpense}
        initialData={editingExpense}
        animationOrigin={animationOrigin}
      />
    </div>
  );
}
