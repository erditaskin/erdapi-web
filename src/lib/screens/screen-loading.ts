import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";

export const createScreenLoading = () => {
  const pending = new Map<string, number>();
  const listeners = new Set<() => void>();
  return {
    isLoading: (id: string) => pending.has(id),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    start: (id: string) => {
      const count = pending.get(id) ?? 0;
      pending.set(id, count + 1);
      if (!count) listeners.forEach((listener) => listener());

      return () => {
        const remaining = (pending.get(id) ?? 1) - 1;
        if (remaining) pending.set(id, remaining);
        else {
          pending.delete(id);
          listeners.forEach((listener) => listener());
        }
      };
    },
  };
};

export const ScreenLoadingContext = createContext<ReturnType<
  typeof createScreenLoading
> | null>(null);
export const ScreenLoadingScope = createContext<string | null>(null);

const subscribeIdle = () => () => undefined;
const idle = () => false;

export const useScreenLoading = (id: string) => {
  const loading = useContext(ScreenLoadingContext);
  return useSyncExternalStore(
    loading?.subscribe ?? subscribeIdle,
    () => loading?.isLoading(id) ?? false,
    idle,
  );
};

export const useScreenPending = (pending: boolean) => {
  const loading = useContext(ScreenLoadingContext);
  const id = useContext(ScreenLoadingScope);
  useEffect(() => {
    if (loading && id && pending) return loading.start(id);
  }, [loading, id, pending]);
};

export const useScreenQuery = <
  TQueryData,
  TError = Error,
  TData = TQueryData,
  TKey extends readonly unknown[] = readonly unknown[],
>(
  options: UseQueryOptions<TQueryData, TError, TData, TKey>,
) => {
  const query = useQuery(options);
  useScreenPending(
    query.isFetching && (query.isPending || query.isPlaceholderData),
  );
  return query;
};
