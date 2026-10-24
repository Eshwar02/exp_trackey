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
    <header className="sticky top-0 z-40 ios-glass-nav transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3.5 group cursor-pointer">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 ring-1 ring-white/60 transition-transform duration-300 group-hover:scale-105 group-active:scale-95">
              <Wallet className="w-5 h-5 drop-shadow-sm" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 bg-clip-text text-transparent">
                  Trackey
                </span>
                <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 backdrop-blur-md shadow-xs">
                  iOS 27
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-3">
            <button
              onClick={handleExport}
              title="Export all expenses to CSV"
              className="ios-btn-glass ios-sheen inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl"
            >
              <Download className="w-3.5 h-3.5 text-slate-600 transition-transform group-hover:-translate-y-0.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              onClick={onOpenAddModal}
              className="ios-btn-primary ios-sheen inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Expense</span>
            </button>

            <div className="h-5 w-px bg-slate-300/60 mx-1"></div>

            {/* User Info & Logout */}
            <div className="flex items-center space-x-2">
              <div className="hidden md:flex items-center space-x-1.5 text-xs text-slate-700 font-semibold bg-white/70 px-3 py-1.5 rounded-xl border border-white/80 shadow-xs backdrop-blur-md">
                <UserIcon className="w-3.5 h-3.5 text-emerald-600" />
                <span>{user?.username}</span>
              </div>

              <button
                onClick={logout}
                title="Log Out"
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 active:scale-90 rounded-xl transition-all duration-200 border border-transparent hover:border-rose-200/50"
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
