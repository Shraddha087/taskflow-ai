import { useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import useTasks from '../hooks/useTasks';
import StatsPanel from '../components/StatsPanel';
import FilterBar from '../components/FilterBar';
import TaskItem from '../components/TaskItem';
import TaskForm from '../components/TaskForm';
import { EmptyState, ErrorState, Loading } from '../components/StateMessage';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { filters, setFilters, tasks, total, stats, state, error, refresh, hasFilters } = useTasks();
  const [editing, setEditing] = useState(null); // null | 'new' | task
  const [notice, setNotice] = useState('');

  async function save(values) {
    if (editing === 'new') await api.createTask(values);
    else await api.updateTask(editing.id, values);
    setEditing(null);
    await refresh();
  }

  async function update(id, changes) {
    try {
      await api.updateTask(id, changes);
      await refresh();
    } catch (e) {
      setNotice(e.message);
    }
  }

  async function remove(task) {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    try {
      await api.deleteTask(task.id);
      await refresh();
    } catch (e) {
      setNotice(e.message);
    }
  }

  return (
    <div className="shell">
      <header className="topbar">
        <h1>TaskFlow AI</h1>
        <div className="inline">
          <span className="muted">{user.name}</span>
          <button className="btn btn-quiet" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="layout">
        <StatsPanel stats={stats} />
        <main>
          <div className="main-head">
            <h2>Tasks <span className="muted">({total})</span></h2>
            <button className="btn btn-primary" onClick={() => setEditing('new')}>New task</button>
          </div>
          <FilterBar filters={filters} setFilters={setFilters} categories={stats?.categories || []} hasFilters={hasFilters} />
          {notice && <p className="alert" role="alert">{notice} <button className="link" onClick={() => setNotice('')}>Dismiss</button></p>}

          {state === 'loading' && <Loading label="Loading tasks" />}
          {state === 'error' && <ErrorState message={error} onRetry={refresh} />}
          {state === 'ready' && tasks.length === 0 && (
            hasFilters ? (
              <EmptyState title="No tasks match" text="Try a different search or clear the filters." />
            ) : (
              <EmptyState
                title="No tasks yet"
                text="Add your first task, then use AI to break it into steps."
                action={<button className="btn btn-primary" onClick={() => setEditing('new')}>Create a task</button>}
              />
            )
          )}
          {state === 'ready' && tasks.length > 0 && (
            <ul className="task-list">
              {tasks.map((t) => <TaskItem key={t.id} task={t} onUpdate={update} onEdit={setEditing} onDelete={remove} />)}
            </ul>
          )}
        </main>
      </div>

      {editing && <TaskForm task={editing === 'new' ? null : editing} categories={stats?.categories || []} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}
