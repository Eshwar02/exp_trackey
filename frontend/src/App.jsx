import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from './context/AuthContext';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';

export default function App() {
  const { isAuthenticated, loading } = useAuth();
  const [authView, setAuthView] = useState('login'); // 'login' | 'register'
  const wasAuthenticated = useRef(isAuthenticated);

  useEffect(() => {
    if (wasAuthenticated.current && !isAuthenticated) setAuthView('login');
    wasAuthenticated.current = isAuthenticated;
  }, [isAuthenticated]);

  if (loading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-slate-900 overflow-hidden">
        <div className="auth-page absolute inset-0" />
        <div className="auth-surface relative z-10 px-8 py-6 flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-semibold text-white/90">
            Loading Trackey...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (authView === 'register') {
      return <Register onSwitchToLogin={() => setAuthView('login')} />;
    }
    return <Login onSwitchToRegister={() => setAuthView('register')} />;
  }

  return <Dashboard />;
}
