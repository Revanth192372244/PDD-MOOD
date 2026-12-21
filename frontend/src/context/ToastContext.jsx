import { createContext, useCallback, useRef, useState } from 'react';

export const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    ({ message, title, type = 'info', duration = 4200 }) => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev.slice(-4), { id, message, title, type }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
      return id;
    },
    [dismissToast]
  );

  const success = useCallback((message, title = 'Success') => {
    return addToast({ message, title, type: 'success' });
  }, [addToast]);

  const error = useCallback((message, title = 'Something went wrong') => {
    return addToast({ message, title, type: 'error', duration: 5500 });
  }, [addToast]);

  const warning = useCallback((message, title = 'Heads up') => {
    return addToast({ message, title, type: 'warning', duration: 5000 });
  }, [addToast]);

  const info = useCallback((message, title = 'Note') => {
    return addToast({ message, title, type: 'info' });
  }, [addToast]);

  return (
    <ToastContext.Provider
      value={{ toasts, addToast, dismissToast, success, error, warning, info }}
    >
      {children}
    </ToastContext.Provider>
  );
}
