import { useState } from 'react';
import api, { errMsg } from '../services/api';
import { PRIORITIES, TYPES } from '../constants';

const empty = { title: '', description: '', type: 'Task', priority: 'Medium', assignee: '' };

export default function IssueForm({ projectId, members, onCreated }) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.post(`/projects/${projectId}/issues`, { ...form, assignee: form.assignee || null });
      setForm(empty);
      onCreated();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card stack" onSubmit={onSubmit}>
      <h3>New issue</h3>
      {error && <div className="alert">{error}</div>}
      <input name="title" placeholder="Title" value={form.title} onChange={onChange} required />
      <textarea name="description" rows={3} placeholder="Description (optional)" value={form.description} onChange={onChange} />
      <div className="row">
        <select name="type" value={form.type} onChange={onChange}>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select name="priority" value={form.priority} onChange={onChange}>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select name="assignee" value={form.assignee} onChange={onChange}>
          <option value="">Unassigned</option>
          {members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
        </select>
        <button className="btn" disabled={busy}>{busy ? 'Creating...' : 'Create issue'}</button>
      </div>
    </form>
  );
}