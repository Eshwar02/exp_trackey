import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, PlusCircle, Download, Wallet, User as UserIcon } from 'lucide-react';
import { expenseAPI } from '../api';

export default function Navbar({ onOpenAddModal, onExportSuccess }) {
  const { user, logout } = useAuth();

  const handleExport = async () => {
    try {
      await expenseAPI.exportCSV();
      if (onExportSuccess) onExportSuccess();
    } catch (err) {
      alert('Failed to export CSV: ' + (err.response?.data?.detail || err.message));
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900">Trackey</span>
              <span className="ml-2 px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Personal
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-3">
            <button
              onClick={handleExport}
              title="Export all expenses to CSV"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Expense</span>
            </button>

            <div className="h-5 w-px bg-slate-200 mx-1"></div>

            {/* User Info & Logout */}
            <div className="flex items-center space-x-2">
              <div className="hidden md:flex items-center space-x-1.5 text-sm text-slate-600 font-medium bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                <UserIcon className="w-4 h-4 text-emerald-600" />
                <span>{user?.username}</span>
              </div>

              <button
                onClick={logout}
                title="Log Out"
                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
