import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './Navbar';
import MetricCards from './MetricCards';
import AnalyticsCharts from './AnalyticsCharts';
import ExpenseFilter, { CATEGORIES } from './ExpenseFilter';
import ExpenseTable from './ExpenseTable';
import ExpenseModal from './ExpenseModal';
import { expenseAPI, analyticsAPI, budgetAPI } from '../api';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { BarChart3, BrainCircuit, CalendarClock, CheckCircle2, MapPin, ReceiptText, Target, TrendingUp, Wallet, LayoutDashboard, LogOut } from 'lucide-react';
import { formatCurrency } from '../utils/currency';
import { useAuth } from '../context/AuthContext';
import { Sparkles } from 'lucide-react';
import SubscriptionsPage from './SubscriptionsPage';
import GoalsPage from './GoalsPage';
import InvestmentsPage from './InvestmentsPage';
import TripsPage from './TripsPage';
import FinancialAssistant from './FinancialAssistant';

const INITIAL_FILTERS = {
  search: '',
  category: '',
  type: '',
  start_date: '',
  end_date: '',
  sort_by: 'date',
  sort_order: 'desc',
};

export default function Dashboard({ isDark, onToggleTheme }) {
  const { user, logout } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsPeriod, setAnalyticsPeriod] = useState('year');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [animationOrigin, setAnimationOrigin] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [activePage, setActivePage] = useState('overview');
  const [budgets, setBudgets] = useState([]);
  const [budgetAmount, setBudgetAmount] = useState('');
  const [budgetCategory, setBudgetCategory] = useState('All categories');
  const [budgetSaving, setBudgetSaving] = useState(false);
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthBudgets = budgets.filter((budget) => budget.month === currentMonth);
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const displayName = user?.given_name?.trim() || user?.username || 'there';
  const pages = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ReceiptText },
    { id: 'subscriptions', label: 'Subscriptions', icon: CalendarClock },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'ai-analysis', label: 'AI chat analysis', icon: BrainCircuit },
    { id: 'budgets', label: 'Budgets', icon: Wallet },
    { id: 'goals', label: 'Goals', icon: Target },
    { id: 'investments', label: 'Investments', icon: TrendingUp },
    { id: 'trips', label: 'Trip expenses', icon: MapPin },
  ];

  useScrollReveal([expenses, analytics, loadingExpenses, loadingAnalytics, activePage]);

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
      if (filters.type) cleanParams.type = filters.type;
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
      cleanParams.period = analyticsPeriod;

      const res = await analyticsAPI.get(cleanParams);
      setAnalytics(res.data);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [analyticsPeriod]);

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
      await budgetAPI.set(currentMonth, amount, budgetCategory);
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
    <div className="dashboard-shell h-screen overflow-hidden text-slate-900 flex">
      <aside className="dashboard-sidebar hidden lg:flex sticky top-0 h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 px-4 py-6">
        <div className="flex items-center gap-3 px-3 pb-10"><div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-600 text-white"><Wallet className="h-5 w-5"/></div><span className="text-lg font-bold tracking-tight">Trackey</span></div>
        <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Workspace</p>
        <nav aria-label="Finance sections" className="flex flex-col gap-1">
          {pages.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => setActivePage(id)} aria-current={activePage === id ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${activePage === id ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}><Icon className="h-4 w-4"/><span>{label}</span></button>)}
        </nav>
        <div className="mt-auto border-t border-slate-100 pt-4"><div className="flex items-center gap-3 rounded-xl px-2 py-2"><span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800">{displayName.charAt(0).toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{displayName}</span><span className="block truncate text-xs text-slate-500" title={user?.trip_user_id}>ID · {user?.trip_user_id || 'Personal account'}</span></span><button type="button" onClick={logout} aria-label="Log out" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><LogOut className="h-4 w-4"/></button></div></div>
      </aside>
      <div className="dashboard-content h-screen min-w-0 flex-1 flex flex-col overflow-y-auto overscroll-contain">
      <Navbar onOpenAddModal={handleOpenAdd} onExportSuccess={() => showToast('Export downloaded successfully')} isDark={isDark} onToggleTheme={onToggleTheme} />

      <main className="flex-1 w-full max-w-[1500px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white text-sm font-semibold rounded-xl shadow-lg animate-in slide-in-from-bottom duration-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 drop-shadow-sm" />
            <span>{toastMessage}</span>
          </div>
        )}

        <nav aria-label="Finance sections" className="dashboard-mobile-nav mb-6 flex gap-1 overflow-x-auto rounded-xl border border-slate-200/80 p-1 lg:hidden">
          {pages.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => setActivePage(id)} aria-current={activePage === id ? 'page' : undefined} className={`shrink-0 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${activePage === id ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50'}`}><Icon className="h-3.5 w-3.5"/><span>{label}</span></button>)}
        </nav>
        <div className="min-w-0">
            <div className="mb-7 reveal-on-scroll is-visible">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 mb-2">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-tight flex items-center gap-2">
                {activePage === 'overview' ? <>{greeting}, <span className="capitalize">{displayName}</span><Sparkles className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" /></> : pages.find((page) => page.id === activePage)?.label}
              </h1>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">{activePage === 'overview' ? 'A clear view of your money, all in one place.' : activePage === 'transactions' ? 'Track your income and spending in one place.' : activePage === 'subscriptions' ? 'Keep recurring bills visible and record each payment.' : activePage === 'goals' ? 'Set savings targets and track your progress.' : activePage === 'investments' ? 'Track invested amounts and update current values.' : activePage === 'trips' ? 'Plan trips and share trip costs by Trackey ID.' : activePage === 'budgets' ? 'Set a monthly spending limit and see remaining balance.' : activePage === 'ai-analysis' ? 'Ask questions and get saving ideas based on your own records.' : 'Understand spending trends and category breakdowns.'}</p>
            </div>

            {activePage === 'overview' && <><MetricCards analytics={analytics} loading={loadingAnalytics} period={analyticsPeriod} /><AnalyticsCharts analytics={analytics} loading={loadingAnalytics} isDark={isDark} period={analyticsPeriod} onPeriodChange={setAnalyticsPeriod} /><ExpenseFilter filters={filters} setFilters={setFilters} onReset={handleResetFilters} /><ExpenseTable expenses={expenses} loading={loadingExpenses} onEdit={handleOpenEdit} onDelete={handleDeleteExpense} /></>}
            {activePage === 'transactions' && <>
              <MetricCards analytics={analytics} loading={loadingAnalytics} period={analyticsPeriod} />
              <ExpenseFilter filters={filters} setFilters={setFilters} onReset={handleResetFilters} />
              <ExpenseTable expenses={expenses} loading={loadingExpenses} onEdit={handleOpenEdit} onDelete={handleDeleteExpense} />
            </>}

            {activePage === 'analytics' && <><MetricCards analytics={analytics} loading={loadingAnalytics} period={analyticsPeriod} /><AnalyticsCharts analytics={analytics} loading={loadingAnalytics} isDark={isDark} period={analyticsPeriod} onPeriodChange={setAnalyticsPeriod} /></>}
            {activePage === 'ai-analysis' && <FinancialAssistant />}

            {activePage === 'subscriptions' && <SubscriptionsPage onDataChanged={() => { fetchExpenses(); fetchAnalytics(); fetchBudgets(); }} />}
            {activePage === 'goals' && <GoalsPage />}
            {activePage === 'investments' && <InvestmentsPage />}
            {activePage === 'trips' && <TripsPage onDataChanged={() => { fetchExpenses(); fetchAnalytics(); fetchBudgets(); }} />}

            {activePage === 'budgets' && <section className="space-y-5" aria-labelledby="budget-heading">
              <form onSubmit={saveBudget} className="glass-card p-6 flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1"><h2 id="budget-heading" className="font-extrabold text-slate-800">Monthly limits</h2><p className="text-xs text-slate-500 mt-1">{new Date(`${currentMonth}-01T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p></div>
                <label className="text-xs font-bold text-slate-600">Category<select value={budgetCategory} onChange={(e) => { const category = e.target.value; setBudgetCategory(category); const existing = currentMonthBudgets.find((budget) => budget.category === category); setBudgetAmount(existing ? String(existing.amount) : ''); }} className="glass-input mt-1 w-full sm:w-48 px-3 py-2.5 rounded-xl text-sm"><option>All categories</option>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
                <label className="text-xs font-bold text-slate-600">Limit (₹)<input type="number" min="0.01" step="0.01" required value={budgetAmount} onChange={(e) => setBudgetAmount(e.target.value)} className="glass-input mt-1 w-full sm:w-36 px-3 py-2.5 rounded-xl text-sm" placeholder="0.00"/></label>
                <button type="submit" disabled={budgetSaving || !budgetAmount} className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold disabled:opacity-50">{budgetSaving ? 'Saving…' : 'Set limit'}</button>
              </form>
              {currentMonthBudgets.length === 0 ? <div className="glass-card p-8 text-center text-slate-500">No limits for this month yet.</div> : <div className="grid lg:grid-cols-2 gap-4">{currentMonthBudgets.map((budget) => <article key={budget.id} className="glass-card p-5">
                <div className="flex items-start justify-between gap-3"><div><h3 className="font-extrabold text-slate-800">{budget.category}</h3><p className="text-xs text-slate-500 mt-1">{formatCurrency(budget.spent)} of {formatCurrency(budget.amount)}</p></div><button onClick={async () => { await budgetAPI.delete(budget.month, budget.category); await fetchBudgets(); }} className="text-xs font-bold text-rose-600 hover:text-rose-700">Remove</button></div>
                <div className="mt-4 h-3 rounded-full bg-slate-200/80 overflow-hidden" role="progressbar" aria-label={`${budget.category} budget spent`} aria-valuenow={Math.min(budget.percentage, 100)} aria-valuemin="0" aria-valuemax="100"><div className={`h-full rounded-full transition-all ${budget.percentage >= 100 ? 'bg-rose-500' : budget.percentage >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(budget.percentage, 100)}%` }}/></div>
                <p className={`mt-2 text-xs font-semibold ${budget.remaining < 0 ? 'text-rose-600' : 'text-slate-500'}`}>{budget.remaining >= 0 ? `${formatCurrency(budget.remaining)} remaining` : `${formatCurrency(Math.abs(budget.remaining))} over budget`} · {budget.percentage}% used</p>
              </article>)}</div>}
            </section>}
        </div>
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
    </div>
  );
}
