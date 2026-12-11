import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';
import { TRANSITIONS, PRIORITIES, TYPES } from '../constants';

export default function IssueModal({ issue, project, onClose, onChanged }) {
  const base = `/projects/${project._id}/issues/${issue._id}`;
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});

  const loadComments = async () => {
    try {
      const { data } = await api.get(`${base}/comments`);
      setComments(data.comments);
    } catch (err) {
      setError(errMsg(err));
    }
  };

  useEffect(() => {
    loadComments();
  }, [issue._id]);

  const run = async (fn) => {
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const changeStatus = (status) =>
    run(async () => {
      await api.patch(`${base}/status`, { status });
      onChanged();
    });

  const startEdit = () => {
    setForm({
      title: issue.title,
      description: issue.description,
      type: issue.type,
      priority: issue.priority,
      assignee: issue.assignee?._id || '',
    });
    setEditing(true);
  };

  const saveEdit = () =>
    run(async () => {
      await api.put(base, { ...form, assignee: form.assignee || null });
      setEditing(false);
      onChanged();
    });

  const remove = () =>
    run(async () => {
      if (!window.confirm('Delete this issue and its comments?')) return;
      await api.delete(base);
      onClose();
      onChanged();
    });

  const addComment = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post(`${base}/comments`, { text });
      setText('');
      loadComments();
    });
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span className="tag">{project.key}-{issue.number}</span>
          <button className="btn secondary" onClick={onClose}>Close</button>
        </div>
        {error && <div className="alert">{error}</div>}

        {editing ? (
          <div className="stack">
            <input value={form.title} onChange={set('title')} />
            <textarea rows={4} value={form.description} onChange={set('description')} />
            <div className="row">
              <select value={form.type} onChange={set('type')}>
                {TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
              <select value={form.priority} onChange={set('priority')}>
                {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
              </select>
              <select value={form.assignee} onChange={set('assignee')}>
                <option value="">Unassigned</option>
                {project.members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
              </select>
            </div>
            <div className="row">
              <button className="btn" onClick={saveEdit}>Save</button>
              <button className="btn secondary" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <h3>{issue.title}</h3>
            <p className="muted">{issue.description || 'No description'}</p>
            <p>
              <span className="tag">{issue.type}</span>{' '}
              <span className={`pill ${issue.priority.toLowerCase()}`}>{issue.priority}</span>
            </p>
            <p className="muted">
              Assignee: {issue.assignee ? issue.assignee.name : 'Unassigned'} · Reporter: {issue.reporter?.name}
            </p>
            <div className="row">
              <button className="btn secondary" onClick={startEdit}>Edit</button>
              <button className="btn danger" onClick={remove}>Delete</button>
            </div>
          </>
        )}

        <h4>Status: {issue.status}</h4>
        <div className="row">
          {TRANSITIONS[issue.status].map((s) => (
            <button key={s} className="btn" onClick={() => changeStatus(s)}>Move to {s}</button>
          ))}
        </div>

        <h4>Comments ({comments.length})</h4>
        {comments.map((c) => (
          <div key={c._id} className="comment">
            <strong>{c.author?.name}</strong>{' '}
            <span className="muted">{new Date(c.createdAt).toLocaleString()}</span>
            <div>{c.text}</div>
          </div>
        ))}
        <form className="row" onSubmit={addComment}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment..." required />
          <button className="btn">Add</button>
        </form>
      </div>
    </div>
  );
}