import React from 'react';
import { Search, Filter, ArrowUpDown, X } from 'lucide-react';

export const CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Housing & Utilities',
  'Entertainment & Leisure',
  'Healthcare',
  'Shopping',
  'Education',
  'Personal Care',
  'Other',
];

export default function ExpenseFilter({ filters, setFilters, onReset }) {
  const handleChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleQuickDate = (preset) => {
    const today = new Date();
    if (preset === 'all') {
      setFilters((prev) => ({ ...prev, start_date: '', end_date: '' }));
    } else if (preset === 'this_month') {
      const start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
      const end = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().slice(0, 10);
      setFilters((prev) => ({ ...prev, start_date: start, end_date: end }));
    } else if (preset === 'last_30') {
      const past = new Date();
      past.setDate(past.getDate() - 30);
      setFilters((prev) => ({ ...prev, start_date: past.toISOString().slice(0, 10), end_date: today.toISOString().slice(0, 10) }));
    }
  };

  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.start_date || filters.end_date || filters.sort_by !== 'date' || filters.sort_order !== 'desc'
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm mb-6 space-y-3">
      {/* Top row: search & quick filters */}
      <div className="flex flex-col md:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title or notes..."
            value={filters.search}
            onChange={(e) => handleChange('search', e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-slate-400"
          />
        </div>

        {/* Category Dropdown */}
        <div className="w-full md:w-56">
          <select
            value={filters.category}
            onChange={(e) => handleChange('category', e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-700 transition-all"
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
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-700 transition-all"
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
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-500 font-medium">Quick Dates:</span>
          <button
            onClick={() => handleQuickDate('all')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
          >
            All
          </button>
          <button
            onClick={() => handleQuickDate('this_month')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
          >
            This Month
          </button>
          <button
            onClick={() => handleQuickDate('last_30')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
          >
            Last 30 Days
          </button>
        </div>

        {/* Date pickers */}
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={filters.start_date}
            onChange={(e) => handleChange('start_date', e.target.value)}
            className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 text-xs focus:outline-none focus:border-emerald-500"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={filters.end_date}
            onChange={(e) => handleChange('end_date', e.target.value)}
            className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 text-xs focus:outline-none focus:border-emerald-500"
          />

          {hasActiveFilters && (
            <button
              onClick={onReset}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg font-medium transition-colors"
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
