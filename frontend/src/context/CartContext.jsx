import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);

const CART_STORAGE_KEY = 'stqr_customer_cart';
const TABLE_STORAGE_KEY = 'stqr_verified_table';
const LAST_ORDER_STORAGE_KEY = 'stqr_last_order_number';

const readJsonSession = (key, fallback) => {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => readJsonSession(CART_STORAGE_KEY, []));
  const [verifiedTable, setVerifiedTableState] = useState(() =>
    readJsonSession(TABLE_STORAGE_KEY, null)
  );
  const [lastOrderNumber, setLastOrderNumberState] = useState(
    () => sessionStorage.getItem(LAST_ORDER_STORAGE_KEY) || ''
  );

  useEffect(() => {
    sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const setVerifiedTable = useCallback((tableObj) => {
    setVerifiedTableState(tableObj);
    if (tableObj) {
      sessionStorage.setItem(TABLE_STORAGE_KEY, JSON.stringify(tableObj));
    } else {
      sessionStorage.removeItem(TABLE_STORAGE_KEY);
    }
  }, []);

  const setLastOrderNumber = useCallback((orderNumber) => {
    setLastOrderNumberState(orderNumber || '');
    if (orderNumber) {
      sessionStorage.setItem(LAST_ORDER_STORAGE_KEY, orderNumber);
    } else {
      sessionStorage.removeItem(LAST_ORDER_STORAGE_KEY);
    }
  }, []);

  const addItem = useCallback((menuItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i._id === menuItem._id);
      if (existing) {
        return prev.map((i) =>
          i._id === menuItem._id
            ? { ...i, quantity: Math.min(i.quantity + 1, 50) }
            : i
        );
      }
      return [...prev, { ...menuItem, quantity: 1 }];
    });
  }, []);

  const updateQuantity = useCallback((menuItemId, quantity) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i._id !== menuItemId);
      }
      return prev.map((i) =>
        i._id === menuItemId ? { ...i, quantity: Math.min(quantity, 50) } : i
      );
    });
  }, []);

  const removeItem = useCallback((menuItemId) => {
    setItems((prev) => prev.filter((i) => i._id !== menuItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        verifiedTable,
        setVerifiedTable,
        lastOrderNumber,
        setLastOrderNumber,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalItems,
        totalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
};
