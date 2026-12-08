import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { PORTAL_STORAGE_KEYS } from '../services/api';
import {
  fetchCurrentAdmin,
  fetchCurrentCustomer,
  fetchCurrentKitchen,
  loginAdminAccount,
  loginCustomerAccount,
  loginKitchenAccount,
  logoutStaff,
  registerCustomerAccount,
} from '../services/authService';

const AuthContext = createContext(null);

const readStoredUser = (portal) => {
  try {
    const raw = localStorage.getItem(PORTAL_STORAGE_KEYS[portal].user);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveSession = (portal, token, user) => {
  const keys = PORTAL_STORAGE_KEYS[portal];
  localStorage.setItem(keys.token, token);
  localStorage.setItem(keys.user, JSON.stringify(user));
};

const clearSessionStorage = (portal) => {
  const keys = PORTAL_STORAGE_KEYS[portal];
  localStorage.removeItem(keys.token);
  localStorage.removeItem(keys.user);
};

export const AuthProvider = ({ children }) => {
  const [sessions, setSessions] = useState(() => ({
    customer: readStoredUser('customer'),
    admin: readStoredUser('admin'),
    kitchen: readStoredUser('kitchen'),
  }));
  const [loading, setLoading] = useState(true);

  const verifyAllSessions = useCallback(async () => {
    const checks = [
      { portal: 'customer', fetcher: fetchCurrentCustomer },
      { portal: 'admin', fetcher: fetchCurrentAdmin },
      { portal: 'kitchen', fetcher: fetchCurrentKitchen },
    ];

    const next = { customer: null, admin: null, kitchen: null };

    await Promise.all(
      checks.map(async ({ portal, fetcher }) => {
        const token = localStorage.getItem(PORTAL_STORAGE_KEYS[portal].token);
        if (!token) {
          clearSessionStorage(portal);
          return;
        }
        try {
          const res = await fetcher();
          next[portal] = res.user;
          localStorage.setItem(
            PORTAL_STORAGE_KEYS[portal].user,
            JSON.stringify(res.user)
          );
        } catch {
          clearSessionStorage(portal);
        }
      })
    );

    setSessions(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    verifyAllSessions();
  }, [verifyAllSessions]);

  const loginCustomer = async (email, password) => {
    const res = await loginCustomerAccount({ email, password });
    saveSession('customer', res.token, res.user);
    setSessions((prev) => ({ ...prev, customer: res.user }));
    return res.user;
  };

  const registerCustomer = async (payload) => {
    const res = await registerCustomerAccount(payload);
    saveSession('customer', res.token, res.user);
    setSessions((prev) => ({ ...prev, customer: res.user }));
    return res.user;
  };

  const loginAdmin = async (email, password) => {
    const res = await loginAdminAccount({ email, password });
    saveSession('admin', res.token, res.user);
    setSessions((prev) => ({ ...prev, admin: res.user }));
    return res.user;
  };

  const loginKitchen = async (email, password) => {
    const res = await loginKitchenAccount({ email, password });
    saveSession('kitchen', res.token, res.user);
    setSessions((prev) => ({ ...prev, kitchen: res.user }));
    return res.user;
  };

  const logoutPortal = async (portal) => {
    try {
      await logoutStaff(portal);
    } catch {
      // Ignore logout network error
    }
    clearSessionStorage(portal);
    setSessions((prev) => ({ ...prev, [portal]: null }));
  };

  const updateCustomerUser = (user) => {
    localStorage.setItem(PORTAL_STORAGE_KEYS.customer.user, JSON.stringify(user));
    setSessions((prev) => ({ ...prev, customer: user }));
  };

  return (
    <AuthContext.Provider
      value={{
        sessions,
        loading,
        customerUser: sessions.customer,
        adminUser: sessions.admin,
        kitchenUser: sessions.kitchen,
        loginCustomer,
        registerCustomer,
        loginAdmin,
        loginKitchen,
        logoutPortal,
        updateCustomerUser,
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
