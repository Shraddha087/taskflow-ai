import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { Field } from '../pages/AuthPage';

const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function TaskForm({ task, categories, onSave, onClose }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'todo',
    priority: task?.priority || 'medium',
    category: task?.category || 'General',
    deadline: toInputDate(task?.deadline),
    subtasks: task?.subtasks.map((s) => ({ title: s.title, done: s.done })) || [],
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [newStep, setNewStep] = useState('');
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current?.querySelector('input')?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const addStep = (title) => setForm((f) => ({ ...f, subtasks: [...f.subtasks, ...[].concat(title).map((t) => ({ title: t, done: false }))].slice(0, 20) }));
  const removeStep = (i) => setForm((f) => ({ ...f, subtasks: f.subtasks.filter((_, j) => j !== i) }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError('');
    try {
      await onSave({ ...form, deadline: form.deadline || null, category: form.category.trim() || 'General' });
    } catch (err) {
      setErrors(err.details || {});
      setFormError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" role="dialog" aria-modal="true" aria-label={task ? 'Edit task' : 'New task'} onSubmit={submit} ref={dialog} noValidate>
        <header>
          <h2>{task ? 'Edit task' : 'New task'}</h2>
          <button type="button" className="btn btn-quiet" onClick={onClose}>Close</button>
        </header>
        {formError && <p className="alert" role="alert">{formError}</p>}

        <Field label="Title" error={errors.title}>
          <input value={form.title} onChange={set('title')} maxLength={120} required />
        </Field>

        <div className="grid-2">
          <Field label="Priority">
            <select value={form.priority} onChange={set('priority')}>
              <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
            </select>
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={set('status')}>
              <option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option>
            </select>
          </Field>
          <Field label="Category" error={errors.category}>
            <input list="category-options" value={form.category} onChange={set('category')} maxLength={40} />
            <datalist id="category-options">{categories.map((c) => <option key={c.name} value={c.name} />)}</datalist>
          </Field>
          <Field label="Deadline" error={errors.deadline}>
            <input type="date" value={form.deadline} onChange={set('deadline')} />
          </Field>
        </div>

        <Field label="Description" error={errors.description}>
          <textarea rows={3} value={form.description} onChange={set('description')} maxLength={2000} />
        </Field>

        <AiAssist
          form={form}
          onUseDescription={(description) => setForm((f) => ({ ...f, description }))}
          onAddSteps={addStep}
        />

        <fieldset className="steps-editor">
          <legend>Steps ({form.subtasks.length}/20)</legend>
          {form.subtasks.length === 0 && <p className="muted">No steps yet. Add your own or ask AI for suggestions.</p>}
          <ul>
            {form.subtasks.map((s, i) => (
              <li key={i}>
                <span>{s.title}</span>
                <button type="button" className="btn btn-quiet" aria-label={`Remove step ${s.title}`} onClick={() => removeStep(i)}>Remove</button>
              </li>
            ))}
          </ul>
          <div className="inline">
            <input
              value={newStep}
              placeholder="Add a step"
              aria-label="New step"
              onChange={(e) => setNewStep(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (newStep.trim()) { addStep(newStep.trim()); setNewStep(''); } } }}
            />
            <button type="button" className="btn" disabled={!newStep.trim()} onClick={() => { addStep(newStep.trim()); setNewStep(''); }}>Add step</button>
          </div>
        </fieldset>

        <footer>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : task ? 'Save changes' : 'Create task'}</button>
        </footer>
      </form>
    </div>
  );
}

// AI suggestions: description writer and step breakdown, each with loading + error handling.
function AiAssist({ form, onUseDescription, onAddSteps }) {
  const [loading, setLoading] = useState(''); // '' | 'describe' | 'breakdown'
  const [error, setError] = useState('');
  const [suggestion, setSuggestion] = useState(null); // { kind, text | steps, source }
  const [picked, setPicked] = useState([]);

  async function run(kind) {
    setLoading(kind);
    setError('');
    setSuggestion(null);
    try {
      if (kind === 'describe') {
        const r = await api.aiDescribe({ title: form.title, category: form.category });
        setSuggestion({ kind, text: r.description, source: r.source });
      } else {
        const r = await api.aiBreakdown({ title: form.title, description: form.description });
        setSuggestion({ kind, steps: r.steps, source: r.source });
        setPicked(r.steps.map((_, i) => i));
      }
    } catch (e) {
      setError(e.details?.title || e.message);
    } finally {
      setLoading('');
    }
  }

  return (
    <section className="ai" aria-label="AI assistant">
      <div className="ai-head">
        <h3>AI assistant</h3>
        <div className="inline">
          <button type="button" className="btn" disabled={!!loading} onClick={() => run('describe')}>
            {loading === 'describe' ? 'Writing…' : 'Write description'}
          </button>
          <button type="button" className="btn" disabled={!!loading} onClick={() => run('breakdown')}>
            {loading === 'breakdown' ? 'Thinking…' : 'Break into steps'}
          </button>
        </div>
      </div>
      {loading && <p className="muted" role="status">Generating suggestion…</p>}
      {error && <p className="alert" role="alert">{error}</p>}
      {suggestion?.kind === 'describe' && (
        <div className="suggestion">
          <p>{suggestion.text}</p>
          <div className="inline">
            <button type="button" className="btn btn-primary" onClick={() => { onUseDescription(suggestion.text); setSuggestion(null); }}>Use this description</button>
            <button type="button" className="btn btn-quiet" onClick={() => setSuggestion(null)}>Dismiss</button>
            <small className="muted">{suggestion.source === 'mock' ? 'Sample output (no AI key configured)' : 'Generated by AI'}</small>
          </div>
        </div>
      )}
      {suggestion?.kind === 'breakdown' && (
        <div className="suggestion">
          <ul>
            {suggestion.steps.map((s, i) => (
              <li key={i}>
                <label>
                  <input type="checkbox" checked={picked.includes(i)} onChange={() => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))} />
                  {s}
                </label>
              </li>
            ))}
          </ul>
          <div className="inline">
            <button type="button" className="btn btn-primary" disabled={!picked.length} onClick={() => { onAddSteps(suggestion.steps.filter((_, i) => picked.includes(i))); setSuggestion(null); }}>
              Add {picked.length} {picked.length === 1 ? 'step' : 'steps'}
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setSuggestion(null)}>Dismiss</button>
            <small className="muted">{suggestion.source === 'mock' ? 'Sample output (no AI key configured)' : 'Generated by AI'}</small>
          </div>
        </div>
      )}
    </section>
  );
}
