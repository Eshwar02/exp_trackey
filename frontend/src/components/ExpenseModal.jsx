import React, { useState, useEffect, useRef } from 'react';
import { X, Check } from 'lucide-react';
import { CATEGORIES } from './ExpenseFilter';
import MoneySackLoader from './MoneySackLoader';
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Gift', 'Other income'];

export default function ExpenseModal({ isOpen, onClose, onSubmit, initialData, animationOrigin }) {
  const [formData, setFormData] = useState({
    type: 'expense',
    title: '',
    amount: '',
    category: CATEGORIES[0],
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimer = useRef(null);

  useEffect(() => {
    if (isOpen) setIsClosing(false);
    return () => clearTimeout(closeTimer.current);
  }, [isOpen]);

  const closeWithAnimation = () => {
    if (isClosing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClose();
      return;
    }
    setIsClosing(true);
    closeTimer.current = setTimeout(onClose, 740);
  };

  useEffect(() => {
    if (initialData) {
      setFormData({
        type: initialData.type || 'expense',
        title: initialData.title || '',
        amount: initialData.amount || '',
        category: initialData.category || CATEGORIES[0],
        date: initialData.date ? initialData.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
        notes: initialData.notes || '',
      });
    } else {
      setFormData({
        type: 'expense',
        title: '',
        amount: '',
        category: CATEGORIES[0],
        date: new Date().toISOString().slice(0, 10),
        notes: '',
      });
    }
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }
    const parsedAmount = parseFloat(formData.amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive amount');
      return;
    }
    if (!formData.date) {
      setError('Please select a date');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        ...formData,
        amount: parsedAmount,
      });
      closeWithAnimation();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`expense-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xl${isClosing ? ' is-closing' : ''}`}>
      <div
        className={`expense-genie glass-card max-w-md w-full shadow-lg overflow-hidden${isClosing ? ' is-closing' : ''}`}
        style={animationOrigin ? {
          '--genie-screen-x': `${animationOrigin.x}px`,
          '--genie-screen-y': `${animationOrigin.y}px`,
        } : undefined}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200/50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">
              {initialData ? 'Edit Transaction' : 'Add New Transaction'}
            </h3>
            <p className="text-xs text-slate-500 font-medium">Capture details with instant synch</p>
          </div>
          <button
            onClick={closeWithAnimation}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors active:scale-90"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4.5">
          {error && (
            <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-700 text-xs font-semibold backdrop-blur-md">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Transaction type</label>
            <div className="grid grid-cols-2 gap-2">
              {['expense', 'income'].map((type) => <button key={type} type="button" onClick={() => setFormData({ ...formData, type, category: type === 'income' ? INCOME_CATEGORIES[0] : CATEGORIES[0] })} className={`rounded-xl py-2.5 text-sm font-bold capitalize border ${formData.type === type ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white/50 text-slate-600 border-slate-200'}`}>{type}</button>)}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
              Title / Item
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Weekly Groceries"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm"
            />
          </div>

          {/* Amount & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 rounded-2xl text-sm text-slate-700 cursor-pointer"
              >
                {(formData.type === 'income' ? INCOME_CATEGORIES : CATEGORIES).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
              Date
            </label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm text-slate-700"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Add details, store name, tags..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm resize-none"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200/50 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={closeWithAnimation}
              className="btn-secondary px-4 py-2.5 text-xs font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold rounded-xl shadow-md disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {loading ? <MoneySackLoader variant="tiny" label="Saving" /> : <span>{initialData ? 'Update Transaction' : 'Add Transaction'}</span>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
