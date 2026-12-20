import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import useDebounce from './useDebounce';

export const DEFAULT_FILTERS = { search: '', status: '', priority: '', category: '', sortBy: 'createdAt', order: 'desc' };

// Owns task list + stats state. Re-fetches when filters change; `refresh` re-fetches after a mutation.
export default function useTasks() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [tasks, setTasks] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const search = useDebounce(filters.search, 300);

  const refresh = useCallback(async () => {
    const id = ++requestId.current; // ignore out-of-order responses
    try {
      const [list, s] = await Promise.all([api.listTasks({ ...filters, search }), api.taskStats()]);
      if (id !== requestId.current) return;
      setTasks(list.tasks);
      setTotal(list.total);
      setStats(s);
      setState('ready');
    } catch (e) {
      if (id !== requestId.current) return;
      setError(e.message);
      setState('error');
    }
  }, [filters.status, filters.priority, filters.category, filters.sortBy, filters.order, search]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setState((s) => (s === 'ready' ? s : 'loading'));
    refresh();
  }, [refresh]);

  const hasFilters = Boolean(filters.search || filters.status || filters.priority || filters.category);
  return { filters, setFilters, tasks, total, stats, state, error, refresh, hasFilters };
}
