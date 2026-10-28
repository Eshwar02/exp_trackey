import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, PlusCircle, Download, Wallet, User as UserIcon } from 'lucide-react';
import { expenseAPI } from '../api';
import ThemeToggle from './ThemeToggle';

export default function Navbar({ onOpenAddModal, onExportSuccess, isDark, onToggleTheme }) {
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
    <header className="sticky top-0 z-40 glass-nav transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3.5 group cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
              <Wallet className="w-5 h-5 drop-shadow-sm" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Trackey</span>
          </div>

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

            <div className="h-5 w-px bg-slate-300/60 mx-1"></div>

            {/* User Info & Logout */}
            <div className="flex items-center space-x-2">
              <div className="hidden md:flex items-center gap-2 text-xs text-slate-700 font-semibold bg-slate-100 px-3 py-1.5 rounded-xl">
                <UserIcon className="w-3.5 h-3.5 text-emerald-600" />
                <span className="flex flex-col leading-tight"><span>{user?.username}</span><span className="text-[10px] text-slate-500">ID · {user?.trip_user_id}</span></span>
              </div>

              <button
                onClick={logout}
                title="Log Out"
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 active:scale-95 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
