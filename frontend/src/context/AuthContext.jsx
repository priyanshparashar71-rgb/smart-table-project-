import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchCurrentStaff, loginStaff, logoutStaff } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('smart_table_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const verifySession = useCallback(async () => {
    const token = localStorage.getItem('smart_table_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await fetchCurrentStaff();
      setUser(res.user);
      localStorage.setItem('smart_table_user', JSON.stringify(res.user));
    } catch {
      localStorage.removeItem('smart_table_token');
      localStorage.removeItem('smart_table_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const login = async (email, password) => {
    const res = await loginStaff({ email, password });
    localStorage.setItem('smart_table_token', res.token);
    localStorage.setItem('smart_table_user', JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await logoutStaff();
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('smart_table_token');
    localStorage.removeItem('smart_table_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
};
