import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Wallet, Lock, User, Mail, ArrowRight } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import MoneySackLoader from './MoneySackLoader';

export default function Register({ onSwitchToLogin, isDark, onToggleTheme }) {
  const { register } = useAuth();
  const [username, setUsername] = useState('');
  const [givenName, setGivenName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await register(username, givenName, email, password);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page min-h-screen flex items-center justify-center p-4">
      <div className="fixed top-5 right-5 z-20"><ThemeToggle isDark={isDark} onToggle={onToggleTheme} /></div>
      <div className="auth-surface max-w-md w-full p-8 sm:p-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white mx-auto mb-5">
            <Wallet className="w-8 h-8 drop-shadow-sm" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Create an Account</h2>
          <p className="text-sm text-slate-600 font-medium mt-3 leading-relaxed">
            Create an account to manage your spending.
          </p>
        </div>

        {error && (
          <div className="p-3 mb-5 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-700 text-xs font-bold backdrop-blur-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Given name</label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input type="text" required maxLength={80} value={givenName} onChange={(e) => setGivenName(e.target.value)} placeholder="Your first name" className="glass-input w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm" />
            </div>
          </div>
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
                placeholder="Choose username"
                className="glass-input w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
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
                placeholder="At least 6 characters"
                className="glass-input w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="glass-input w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold rounded-2xl shadow-lg disabled:opacity-50"
          >
            {loading ? <MoneySackLoader variant="tiny" label="Creating account" /> : <><span>Create Account</span><ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-slate-600 font-medium">
          Already have an account?{' '}
          <button
            onClick={onSwitchToLogin}
            className="font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}
