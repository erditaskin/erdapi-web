"use client";
import { useCallback, useEffect, useRef } from "react";
/** Event-only scheduler. Callers handle their own async errors and request cancellation. */
export const useDebouncedCallback = <T>(
  callback: (value: T) => void,
  delay = 400,
) => {
  const latest = useRef(callback),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    latest.current = callback;
  }, [callback]);
  const cancel = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => cancel, [cancel, delay]);
  const flush = useCallback(
    (value: T) => {
      cancel();
      latest.current(value);
    },
    [cancel],
  );
  const schedule = useCallback(
    (value: T) => {
      cancel();
      timer.current = setTimeout(() => {
        timer.current = null;
        latest.current(value);
      }, delay);
    },
    [cancel, delay],
  );
  return { schedule, flush, cancel };
};
