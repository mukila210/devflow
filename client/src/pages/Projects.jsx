import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../services/api';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', key: '', description: '' });

  const load = async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data.projects);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/projects', form);
      setForm({ name: '', key: '', description: '' });
      load();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  return (
    <>
      <h2>Your projects</h2>
      {error && <div className="alert">{error}</div>}

      <form className="card row" onSubmit={onSubmit}>
        <input name="name" placeholder="Project name" value={form.name} onChange={onChange} required />
        <input name="key" placeholder="KEY (2-5 letters)" value={form.key} onChange={onChange} maxLength={5} required />
        <input name="description" placeholder="Description (optional)" value={form.description} onChange={onChange} />
        <button className="btn">Create</button>
      </form>

      {loading ? (
        <p className="muted">Loading...</p>
      ) : projects.length === 0 ? (
        <p className="muted">No projects yet. Create your first one above.</p>
      ) : (
        <div className="grid">
          {projects.map((p) => (
            <Link key={p._id} to={`/projects/${p._id}`} className="card project">
              <span className="tag">{p.key}</span>
              <h3>{p.name}</h3>
              <p className="muted">{p.description || 'No description'}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}