import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'malabar_counter_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [authNotice, setAuthNotice] = useState('');

  const refreshMe = useCallback(async (activeToken) => {
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/me', { token: activeToken });
      setUser(data.user);
      setAuthNotice('');
    } catch (err) {
      // Only clear credentials on explicit 401/403; preserve session on transient cold-start/network errors
      if (err.status === 401 || err.status === 403) {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
        setUser(null);
      } else {
        setAuthNotice(
          'Could not verify session right now (API may be waking up). Your login is preserved.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe(token);
  }, [token, refreshMe]);

  function saveSession(nextToken, nextUser) {
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setAuthNotice('');
  }

  function updateUser(nextUser) {
    setUser(nextUser);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
    setAuthNotice('Signed out of Malabar Counter.');
  }

  function clearAuthNotice() {
    setAuthNotice('');
  }

  function retrySession() {
    if (token) {
      refreshMe(token);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        saveSession,
        updateUser,
        logout,
        authNotice,
        clearAuthNotice,
        retrySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
