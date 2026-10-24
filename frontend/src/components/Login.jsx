import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Wallet, Lock, User, ArrowRight, Sparkles } from 'lucide-react';

export default function Login({ onSwitchToRegister }) {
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
    <div className="relative min-h-screen flex items-center justify-center p-4 bg-slate-900 overflow-hidden">
      {/* Ambient Moving Mesh Orbs */}
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-500/25 blur-3xl ios-bg-orb-1" />
      <div className="absolute top-1/2 -right-32 w-[32rem] h-[32rem] rounded-full bg-cyan-500/20 blur-3xl ios-bg-orb-2" />
      <div className="absolute -bottom-24 left-1/3 w-[30rem] h-[30rem] rounded-full bg-indigo-500/20 blur-3xl ios-bg-orb-3" />

      <div className="relative z-10 max-w-md w-full ios-glass-card p-8 sm:p-10 border-white/70 shadow-2xl">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-xl shadow-emerald-500/30 mx-auto mb-4.5 ring-1 ring-white/70">
            <Wallet className="w-8 h-8 drop-shadow-sm" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 backdrop-blur-md mb-2">
            <Sparkles className="w-3 h-3 text-emerald-600" />
            iOS 27 Glass System
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Welcome to Trackey</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Real-time financial telemetry & intelligent budgeting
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
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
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
                className="ios-glass-input w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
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
                className="ios-glass-input w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="ios-btn-primary ios-sheen w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold rounded-2xl shadow-lg disabled:opacity-50"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500 font-medium">
          Don't have an account?{' '}
          <button
            onClick={onSwitchToRegister}
            className="font-bold text-emerald-600 hover:text-emerald-700 underline underline-offset-2"
          >
            Create an account
          </button>
        </div>
      </div>
    </div>
  );
}
