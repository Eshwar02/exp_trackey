import React from 'react';
import { Search, Filter, ArrowUpDown, X, Sparkles } from 'lucide-react';

export const CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Housing & Utilities',
  'Entertainment & Leisure',
  'Healthcare',
  'Shopping',
  'Education',
  'Personal Care',
  'Subscriptions',
  'Other',
];

const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function ExpenseFilter({ filters, setFilters, onReset }) {
  const handleChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleQuickDate = (preset) => {
    const today = new Date();
    if (preset === 'all') {
      setFilters((prev) => ({ ...prev, start_date: '', end_date: '' }));
    } else if (preset === 'this_month') {
      const start = formatLocalDate(new Date(today.getFullYear(), today.getMonth(), 1));
      const end = formatLocalDate(new Date(today.getFullYear(), today.getMonth() + 1, 0));
      setFilters((prev) => ({ ...prev, start_date: start, end_date: end }));
    } else if (preset === 'last_30') {
      const past = new Date(today);
      past.setDate(past.getDate() - 30);
      setFilters((prev) => ({ ...prev, start_date: formatLocalDate(past), end_date: formatLocalDate(today) }));
    }
  };

  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.type || filters.start_date || filters.end_date || filters.sort_by !== 'date' || filters.sort_order !== 'desc'
  );

  return (
    <div className="glass-card p-6 sm:p-7 mb-8 space-y-5 reveal-on-scroll stagger-3">
      {/* Top row: search & quick filters */}
      <div className="flex flex-col md:flex-row gap-3.5">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title or notes..."
            value={filters.search}
            onChange={(e) => handleChange('search', e.target.value)}
            className="glass-input w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm placeholder:text-slate-400 text-slate-800"
          />
        </div>

        <div className="w-full md:w-40">
          <select value={filters.type || ''} onChange={(e) => handleChange('type', e.target.value)} aria-label="Filter transaction type" className="glass-input w-full px-3.5 py-2.5 rounded-2xl text-sm text-slate-700 cursor-pointer">
            <option value="">All types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
          </select>
        </div>

        {/* Category Dropdown */}
        <div className="w-full md:w-56">
          <select
            value={filters.category}
            onChange={(e) => handleChange('category', e.target.value)}
            className="glass-input w-full px-3.5 py-2.5 rounded-2xl text-sm text-slate-700 cursor-pointer"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Dropdown */}
        <div className="w-full md:w-52">
          <select
            value={`${filters.sort_by}_${filters.sort_order}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split('_');
              setFilters((prev) => ({ ...prev, sort_by: sb, sort_order: so }));
            }}
            className="glass-input w-full px-3.5 py-2.5 rounded-2xl text-sm text-slate-700 cursor-pointer"
          >
            <option value="date_desc">Newest Date</option>
            <option value="date_asc">Oldest Date</option>
            <option value="amount_desc">Highest Amount</option>
            <option value="amount_asc">Lowest Amount</option>
            <option value="title_asc">Title (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Bottom row: date filters & preset buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/50 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-500 font-semibold tracking-wide flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            Quick Dates:
          </span>
          <button
            onClick={() => handleQuickDate('all')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition-all duration-300 ${
              !filters.start_date && !filters.end_date
                ? 'btn-primary text-white shadow-xs'
                : 'btn-secondary text-slate-700'
            }`}
          >
            All
          </button>
          <button
            onClick={() => handleQuickDate('this_month')}
            className="btn-secondary px-3 py-1.5 rounded-xl font-semibold text-slate-700"
          >
            This Month
          </button>
          <button
            onClick={() => handleQuickDate('last_30')}
            className="btn-secondary px-3 py-1.5 rounded-xl font-semibold text-slate-700"
          >
            Last 30 Days
          </button>
        </div>

        {/* Date pickers */}
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="date"
            value={filters.start_date}
            onChange={(e) => handleChange('start_date', e.target.value)}
            className="glass-input px-2.5 py-1.5 rounded-xl text-slate-700 text-xs"
          />
          <span className="text-slate-400 font-medium">to</span>
          <input
            type="date"
            value={filters.end_date}
            onChange={(e) => handleChange('end_date', e.target.value)}
            className="glass-input px-2.5 py-1.5 rounded-xl text-slate-700 text-xs"
          />

          {hasActiveFilters && (
            <button
              onClick={onReset}
              className="btn-danger inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs transition-all"
            >
              <X className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
