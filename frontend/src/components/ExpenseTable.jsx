import React, { useState } from 'react';
import { Edit2, Trash2, Calendar, FileText, AlertTriangle } from 'lucide-react';

const CATEGORY_STYLES = {
  'Food & Dining': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Transportation': 'bg-blue-50 text-blue-700 border-blue-200',
  'Housing & Utilities': 'bg-amber-50 text-amber-700 border-amber-200',
  'Entertainment & Leisure': 'bg-pink-50 text-pink-700 border-pink-200',
  'Healthcare': 'bg-rose-50 text-rose-700 border-rose-200',
  'Shopping': 'bg-purple-50 text-purple-700 border-purple-200',
  'Education': 'bg-cyan-50 text-cyan-700 border-cyan-200',
  'Personal Care': 'bg-teal-50 text-teal-700 border-teal-200',
  'Other': 'bg-slate-100 text-slate-700 border-slate-200',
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
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm text-center">
        <div className="inline-block w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm text-slate-500">Loading your expenses...</p>
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center shadow-sm">
        <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 border border-emerald-100">
          💸
        </div>
        <h4 className="text-base font-bold text-slate-800 mb-1">No expenses found</h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          No records match your filter criteria. Click "Add Expense" to record a new transaction.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Date</th>
                <th className="py-3.5 px-4">Title</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 hidden md:table-cell">Notes</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {expenses.map((expense) => {
                const categoryClass =
                  CATEGORY_STYLES[expense.category] || 'bg-slate-100 text-slate-700 border-slate-200';
                return (
                  <tr key={expense.id} className="hover:bg-slate-50/80 transition-colors group">
                    {/* Date */}
                    <td className="py-3.5 px-4 sm:px-6 whitespace-nowrap text-xs text-slate-500 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{expense.date}</span>
                      </div>
                    </td>

                    {/* Title */}
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      <div>{expense.title}</div>
                      {expense.notes && (
                        <div className="md:hidden text-xs font-normal text-slate-400 mt-0.5 truncate max-w-xs">
                          {expense.notes}
                        </div>
                      )}
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${categoryClass}`}
                      >
                        {expense.category}
                      </span>
                    </td>

                    {/* Notes */}
                    <td className="py-3.5 px-4 hidden md:table-cell text-xs text-slate-500 max-w-xs truncate">
                      {expense.notes ? (
                        <span title={expense.notes}>{expense.notes}</span>
                      ) : (
                        <span className="text-slate-300 italic">—</span>
                      )}
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                      ${expense.amount.toFixed(2)}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => onEdit(expense)}
                          title="Edit Expense"
                          className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteId(expense.id)}
                          title="Delete Expense"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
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

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 text-center">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-800 mb-1">Delete Expense?</h4>
            <p className="text-xs text-slate-500 mb-5">
              Are you sure you want to delete this expense record? This action cannot be undone.
            </p>
            <div className="flex items-center justify-center space-x-3">
              <button
                onClick={() => setDeleteId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition-colors"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
