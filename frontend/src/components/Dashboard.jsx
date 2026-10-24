import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './Navbar';
import MetricCards from './MetricCards';
import AnalyticsCharts from './AnalyticsCharts';
import ExpenseFilter from './ExpenseFilter';
import ExpenseTable from './ExpenseTable';
import ExpenseModal from './ExpenseModal';
import { expenseAPI, analyticsAPI } from '../api';
import { CheckCircle2 } from 'lucide-react';

const INITIAL_FILTERS = {
  search: '',
  category: '',
  start_date: '',
  end_date: '',
  sort_by: 'date',
  sort_order: 'desc',
};

export default function Dashboard() {
  const [expenses, setExpenses] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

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

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (expense) => {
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
  };

  const handleDeleteExpense = async (id) => {
    try {
      await expenseAPI.delete(id);
      showToast('Expense deleted');
      fetchExpenses();
      fetchAnalytics();
    } catch (err) {
      alert('Failed to delete expense: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar onOpenAddModal={handleOpenAdd} onExportSuccess={() => showToast('Export downloaded successfully')} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toast notification */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white text-xs font-semibold rounded-2xl shadow-xl animate-in slide-in-from-bottom duration-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Welcome Banner */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Expense Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Real-time financial summary and transaction history
            </p>
          </div>
        </div>

        {/* 4 Metric summary cards */}
        <MetricCards analytics={analytics} loading={loadingAnalytics} />

        {/* Charts: Monthly Trend + Category Doughnut */}
        <AnalyticsCharts analytics={analytics} loading={loadingAnalytics} />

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
      />
    </div>
  );
}
