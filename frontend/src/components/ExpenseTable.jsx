import React, { useState } from 'react';
import { Edit2, Trash2, Calendar, AlertTriangle } from 'lucide-react';
import { formatCurrency } from '../utils/currency';

const CATEGORY_STYLES = {
  'Food & Dining': 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 shadow-xs shadow-emerald-500/10',
  'Transportation': 'bg-blue-500/15 text-blue-700 border-blue-500/30 shadow-xs shadow-blue-500/10',
  'Housing & Utilities': 'bg-amber-500/15 text-amber-700 border-amber-500/30 shadow-xs shadow-amber-500/10',
  'Entertainment & Leisure': 'bg-pink-500/15 text-pink-700 border-pink-500/30 shadow-xs shadow-pink-500/10',
  'Healthcare': 'bg-rose-500/15 text-rose-700 border-rose-500/30 shadow-xs shadow-rose-500/10',
  'Shopping': 'bg-purple-500/15 text-purple-700 border-purple-500/30 shadow-xs shadow-purple-500/10',
  'Education': 'bg-cyan-500/15 text-cyan-700 border-cyan-500/30 shadow-xs shadow-cyan-500/10',
  'Personal Care': 'bg-teal-500/15 text-teal-700 border-teal-500/30 shadow-xs shadow-teal-500/10',
  'Subscriptions': 'bg-violet-500/15 text-violet-700 border-violet-500/30 shadow-xs shadow-violet-500/10',
  'Other': 'bg-slate-500/15 text-slate-700 border-slate-500/30 shadow-xs shadow-slate-500/10',
};

export default function ExpenseTable({ expenses, loading, onEdit, onDelete }) {
  const [deleteId, setDeleteId] = useState(null);

  const confirmDelete = async () => {
    if (deleteId) {
      await onDelete(deleteId);
      setDeleteId(null);
    }
  };

  if (loading) {
    return (
      <div className="glass-card p-12 text-center reveal-on-scroll stagger-4">
        <div className="inline-block w-9 h-9 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm font-semibold text-slate-500">Loading your transactions...</p>
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="glass-card p-12 text-center reveal-on-scroll stagger-4 border-dashed border-slate-300/80">
        <div className="w-16 h-16 bg-emerald-500/15 rounded-3xl flex items-center justify-center text-3xl mx-auto mb-4 border border-emerald-500/30 shadow-inner">
          💸
        </div>
        <h4 className="text-base font-extrabold text-slate-800 mb-1">No transactions found</h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          No records match your criteria. Tap "Add Transaction" to record income or an expense.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="glass-card overflow-hidden reveal-on-scroll stagger-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/40 border-b border-slate-200/60 text-[11px] font-bold text-slate-500 uppercase tracking-wider backdrop-blur-md">
                <th className="py-4 px-4 sm:px-6">Date</th>
                <th className="py-4 px-4">Title</th>
                <th className="py-4 px-4">Category</th>
                <th className="py-4 px-4 hidden md:table-cell">Notes</th>
                <th className="py-4 px-4 text-right">Amount (INR)</th>
                <th className="py-4 px-4 sm:px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/40 text-sm">
              {expenses.map((expense) => {
                const categoryClass =
                  CATEGORY_STYLES[expense.category] || 'bg-slate-500/10 text-slate-700 border-slate-400/30';
                return (
                  <tr
                    key={expense.id}
                    className="hover:bg-white/60 transition-colors duration-200 group"
                  >
                    {/* Date */}
                    <td className="py-4 px-4 sm:px-6 whitespace-nowrap text-xs text-slate-500 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{expense.date}</span>
                      </div>
                    </td>

                    {/* Title */}
                    <td className="py-4 px-4 font-bold text-slate-800">
                      <div>{expense.title}</div>
                      <span className={`text-[10px] uppercase tracking-wide font-bold ${expense.type === 'income' ? 'text-blue-600' : 'text-slate-500'}`}>{expense.type || 'expense'}</span>
                      {expense.trip_name && <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-violet-700"><span className="rounded-full bg-violet-500/10 px-2 py-0.5">Trip · {expense.trip_name}</span>{expense.location && <span className="text-slate-500">{expense.location}</span>}</div>}
                      {expense.notes && (
                        <div className="md:hidden text-xs font-normal text-slate-500 mt-0.5 truncate max-w-xs">
                          {expense.notes}
                        </div>
                      )}
                    </td>

                    {/* Category */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-3 py-1 text-xs font-bold rounded-full border backdrop-blur-md ${categoryClass}`}
                      >
                        {expense.category}
                      </span>
                    </td>

                    {/* Notes */}
                    <td className="py-4 px-4 hidden md:table-cell text-xs text-slate-500 max-w-xs truncate">
                      {expense.notes ? (
                        <span title={expense.notes}>{expense.notes}</span>
                      ) : (
                        <span className="text-slate-300 italic">—</span>
                      )}
                    </td>

                    {/* Amount */}
                    <td className={`py-4 px-4 text-right font-black whitespace-nowrap tracking-tight ${expense.type === 'income' ? 'text-blue-700' : 'text-slate-900'}`}>
                      {expense.type === 'income' ? '+' : '−'}{formatCurrency(expense.amount)}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4 sm:px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => onEdit(expense)}
                          title="Edit Transaction"
                          className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-500/15 rounded-xl transition-all duration-200 active:scale-90"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteId(expense.id)}
                          title="Delete Expense"
                          className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-500/15 rounded-xl transition-all duration-200 active:scale-90"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-200">
          <div className="glass-card max-w-sm w-full p-6 text-center shadow-lg">
            <div className="w-13 h-13 bg-rose-500/15 text-rose-600 rounded-3xl flex items-center justify-center mx-auto mb-3.5 border border-rose-500/25">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-black text-slate-900 tracking-tight mb-1.5">Delete Transaction?</h4>
            <p className="text-xs text-slate-500/90 mb-6 font-medium leading-relaxed">
              Are you sure you want to delete this transaction? This action cannot be undone.
            </p>
            <div className="flex items-center justify-center space-x-3">
              <button
                onClick={() => setDeleteId(null)}
                className="btn-secondary px-4 py-2.5 text-xs font-bold rounded-xl flex-1"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="btn-danger px-4 py-2.5 text-xs font-bold rounded-xl flex-1"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
