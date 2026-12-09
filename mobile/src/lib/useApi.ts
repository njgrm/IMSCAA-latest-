import { useCallback, useEffect, useRef, useState } from 'react';
import { apiGetCached, ApiError, Params, useApiBaseVersion } from './api';

export interface QueryState<T> {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  cached: boolean;
  cachedAt?: number;
}

export interface QueryResult<T> extends QueryState<T> {
  refresh: () => void;
  reload: () => void;
  setData: (updater: (previous: T | null) => T | null) => void;
}

export function useApiQuery<T>(
  key: string,
  path: string,
  params?: Params,
  options?: { enabled?: boolean }
): QueryResult<T> {
  const enabled = options?.enabled !== false;
  const version = useApiBaseVersion();
  const [state, setState] = useState<QueryState<T>>({
    data: null,
    loading: enabled,
    refreshing: false,
    error: null,
    cached: false,
  });
  const alive = useRef(true);
  const mounted = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const run = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (!enabled) return;
      setState((previous) => ({
        ...previous,
        loading: mode === 'initial' && previous.data === null,
        refreshing: mode === 'refresh',
        error: null,
      }));
      try {
        const result = await apiGetCached<T>(path, params);
        if (!alive.current) return;
        setState({
          data: result.data,
          loading: false,
          refreshing: false,
          error: null,
          cached: result.cached,
          cachedAt: result.cachedAt,
        });
      } catch (error) {
        if (!alive.current) return;
        const message = error instanceof ApiError ? error.message : 'Something went wrong while loading this screen.';
        setState((previous) => ({ ...previous, loading: false, refreshing: false, error: message }));
      }
    },
    // params is usually a literal object; stable key covers identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabled, key, version]
  );

  useEffect(() => {
    if (!enabled) {
      setState((previous) => ({ ...previous, loading: false }));
      return;
    }
    if (!mounted.current) mounted.current = true;
    void run('initial');
  }, [enabled, run]);

  const refresh = useCallback(() => {
    void run('refresh');
  }, [run]);

  const reload = useCallback(() => {
    void run('initial');
  }, [run]);

  const setData = useCallback((updater: (previous: T | null) => T | null) => {
    setState((previous) => ({ ...previous, data: updater(previous.data) }));
  }, []);

  return { ...state, refresh, reload, setData };
}
