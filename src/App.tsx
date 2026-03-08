import React, { useState, useEffect } from 'react';
import { LoadingScreen } from './components/LoadingScreen';
import { AuthPage } from './components/AuthPage';
import { Dashboard } from './components/Dashboard';

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('knight_token');
      const headers: any = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/user/me', { headers });
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
      } else if (res.status === 401) {
        localStorage.removeItem('knight_token');
      }
    } catch (err) {
      console.error('Auth check failed');
    } finally {
      setIsCheckingAuth(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('knight_token');
    setUser(null);
  };

  if (isLoading) {
    return <LoadingScreen onComplete={() => setIsLoading(false)} />;
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <div className="text-gold font-cinzel animate-pulse">Consulting the Scribes...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {user ? (
        <Dashboard user={user} onLogout={handleLogout} onRefresh={checkAuth} />
      ) : (
        <AuthPage onAuthSuccess={setUser} />
      )}
    </div>
  );
}
