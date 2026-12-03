import { useEffect, useRef } from 'react';

/**
 * Runs a callback immediately (optional) and repeatedly every `intervalMs`.
 */
const usePolling = (callback, intervalMs = 5000, enabled = true) => {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled || !intervalMs) return undefined;
    const id = setInterval(() => {
      savedCallback.current();
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled]);
};

export default usePolling;
