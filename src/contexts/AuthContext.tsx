import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api, type AccountStats, type AccountUser } from '../network/api';
import { socket } from '../network/socket';
import { AuthContext } from './authState';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [stats, setStats] = useState<AccountStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const current = await api.me();
      setUser(current.user);
      const nextStats = await api.stats();
      setStats(nextStats);
    } catch (err) {
      setUser(null);
      setStats(null);
      if (err instanceof Error && err.message !== 'login_required') setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      refresh();
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [refresh]);

  const login = useCallback(async (username: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.login(username, password);
      setUser(result.user);
      const nextStats = await api.stats();
      setStats(nextStats);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'login_failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (username: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.register(username, password);
      setUser(result.user);
      const nextStats = await api.stats();
      setStats(nextStats);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'register_failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await api.logout();
      setUser(null);
      setStats(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'logout_failed');
    } finally {
      socket.disconnect();
      setLoading(false);
    }
  }, []);

  const value = useMemo(() => ({
    user,
    stats,
    loading,
    error,
    refresh,
    login,
    register,
    logout,
  }), [error, loading, login, logout, refresh, register, stats, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
