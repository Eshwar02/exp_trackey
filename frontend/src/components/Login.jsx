import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Wallet, Lock, User, ArrowRight } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import MoneySackLoader from './MoneySackLoader';

export default function Login({ onSwitchToRegister, isDark, onToggleTheme }) {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page min-h-screen flex items-center justify-center p-4">
      <div className="fixed top-5 right-5 z-20"><ThemeToggle isDark={isDark} onToggle={onToggleTheme} /></div>
      <div className="auth-surface max-w-md w-full p-8 sm:p-10">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white mx-auto mb-5">
            <Wallet className="w-8 h-8 drop-shadow-sm" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Welcome to Trackey</h2>
          <p className="text-sm text-slate-600 font-medium mt-3 leading-relaxed">
            Track expenses and plan your monthly budget.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 mb-5 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-700 text-xs font-bold backdrop-blur-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="glass-input w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="glass-input w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold rounded-2xl shadow-lg disabled:opacity-50"
          >
            {loading ? <MoneySackLoader variant="tiny" label="Signing in" /> : <><span>Sign In</span><ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-slate-600 font-medium">
          Don't have an account?{' '}
          <button
            onClick={onSwitchToRegister}
            className="font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
          >
            Create an account
          </button>
        </div>
      </div>
    </div>
  );
}
