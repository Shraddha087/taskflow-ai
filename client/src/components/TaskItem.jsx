import { useState } from 'react';

const STATUS_LABEL = { todo: 'To do', 'in-progress': 'In progress', done: 'Done' };
const fmt = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export default function TaskItem({ task, onUpdate, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const done = task.status === 'done';
  const overdue = task.deadline && !done && new Date(task.deadline) < new Date();
  const doneSteps = task.subtasks.filter((s) => s.done).length;

  async function patch(changes) {
    setBusy(true);
    try { await onUpdate(task.id, changes); } finally { setBusy(false); }
  }
  const toggleStep = (id) =>
    patch({ subtasks: task.subtasks.map((s) => ({ title: s.title, done: s.id === id ? !s.done : s.done })) });

  return (
    <li className={`task p-${task.priority} ${done ? 'is-done' : ''}`} aria-busy={busy}>
      <input
        type="checkbox"
        className="task-check"
        checked={done}
        disabled={busy}
        aria-label={done ? `Mark "${task.title}" as to do` : `Mark "${task.title}" as done`}
        onChange={() => patch({ status: done ? 'todo' : 'done' })}
      />
      <div className="task-main">
        <h3>{task.title}</h3>
        {task.description && <p className="task-desc">{task.description}</p>}
        <p className="task-meta">
          <span className={`tag tag-${task.priority}`}>{task.priority}</span>
          <span>{task.category}</span>
          {task.deadline && <span className={overdue ? 'overdue' : ''}>{overdue ? 'Overdue: ' : 'Due '}{fmt(task.deadline)}</span>}
          {task.subtasks.length > 0 && (
            <button className="link" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              {doneSteps}/{task.subtasks.length} steps
            </button>
          )}
        </p>
        {open && (
          <ul className="steps">
            {task.subtasks.map((s) => (
              <li key={s.id}>
                <label>
                  <input type="checkbox" checked={s.done} disabled={busy} onChange={() => toggleStep(s.id)} />
                  <span className={s.done ? 'is-done' : ''}>{s.title}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="task-actions">
        <select aria-label={`Status of ${task.title}`} value={task.status} disabled={busy} onChange={(e) => patch({ status: e.target.value })}>
          {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn btn-quiet" onClick={() => onEdit(task)}>Edit</button>
        <button className="btn btn-quiet btn-danger" onClick={() => onDelete(task)}>Delete</button>
      </div>
    </li>
  );
}
