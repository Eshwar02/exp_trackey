import React from 'react';
import { PlusCircle, Download } from 'lucide-react';
import { expenseAPI } from '../api';
import ThemeToggle from './ThemeToggle';

export default function Navbar({ onOpenAddModal, onExportSuccess, isDark, onToggleTheme }) {
  const handleExport = async () => {
    try {
      await expenseAPI.exportCSV();
      if (onExportSuccess) onExportSuccess();
    } catch (err) {
      alert('Failed to export CSV: ' + (err.response?.data?.detail || err.message));
    }
  };

  return (
    <header className="sticky top-0 z-40 glass-nav transition-all duration-300">
      <div className="w-full px-5 sm:px-8 lg:px-10">
        <div className="flex items-center justify-end h-16">
          {/* Actions */}
          <div className="flex items-center space-x-3">
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
            <button
              onClick={handleExport}
              title="Export all expenses to CSV"
              className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl"
            >
              <Download className="w-3.5 h-3.5 text-slate-600 transition-transform group-hover:-translate-y-0.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              onClick={(event) => onOpenAddModal(event.currentTarget)}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Transaction</span>
            </button>

          </div>
        </div>
      </div>
    </header>
  );
}
