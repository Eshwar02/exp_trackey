import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from './context/AuthContext';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import ThemeToggle from './components/ThemeToggle';

export default function App() {
  const { isAuthenticated, loading } = useAuth();
  const [authView, setAuthView] = useState('login'); // 'login' | 'register'
  const [isDark, setIsDark] = useState(() => localStorage.getItem('trackey-theme') === 'dark');
  const toggleTheme = () => setIsDark((dark) => {
    const next = !dark;
    localStorage.setItem('trackey-theme', next ? 'dark' : 'light');
    return next;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }, [isDark]);
  const wasAuthenticated = useRef(isAuthenticated);

  useEffect(() => {
    if (wasAuthenticated.current && !isAuthenticated) setAuthView('login');
    wasAuthenticated.current = isAuthenticated;
  }, [isAuthenticated]);

  if (loading) {
    return (
      <div className="auth-page relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="auth-page absolute inset-0" />
        <div className="fixed top-5 right-5 z-20"><ThemeToggle isDark={isDark} onToggle={toggleTheme} /></div>
        <div className="auth-surface relative z-10 px-8 py-6 flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-semibold text-slate-700">
            Loading Trackey...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (authView === 'register') {
      return <Register onSwitchToLogin={() => setAuthView('login')} isDark={isDark} onToggleTheme={toggleTheme} />;
    }
    return <Login onSwitchToRegister={() => setAuthView('register')} isDark={isDark} onToggleTheme={toggleTheme} />;
  }

  return <Dashboard isDark={isDark} onToggleTheme={toggleTheme} />;
}
