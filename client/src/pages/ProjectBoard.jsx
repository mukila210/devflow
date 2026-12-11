import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { STATUSES, PRIORITIES, TYPES } from '../constants';
import IssueCard from '../components/IssueCard';
import IssueForm from '../components/IssueForm';
import IssueModal from '../components/IssueModal';

export default function ProjectBoard() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [issues, setIssues] = useState([]);
  const [stats, setStats] = useState({ byStatus: {}, byPriority: {} });
  const [filters, setFilters] = useState({ search: '', priority: '', type: '', assignee: '' });
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberMsg, setMemberMsg] = useState('');

  const loadProject = useCallback(async () => {
    try {
      const { data } = await api.get(`/projects/${projectId}`);
      setProject(data.project);
    } catch (err) {
      setError(errMsg(err));
    }
  }, [projectId]);

  const loadIssues = useCallback(async () => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    try {
      const [issuesRes, statsRes] = await Promise.all([
        api.get(`/projects/${projectId}/issues`, { params }),
        api.get(`/projects/${projectId}/stats`),
      ]);
      setIssues(issuesRes.data.issues);
      setStats(statsRes.data);
    } catch (err) {
      setError(errMsg(err));
    }
  }, [projectId, filters]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const onFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const addMember = async (e) => {
    e.preventDefault();
    setMemberMsg('');
    try {
      const { data } = await api.post(`/projects/${projectId}/members`, { email: memberEmail });
      setMemberMsg(data.message);
      setMemberEmail('');
      loadProject();
    } catch (err) {
      setMemberMsg(errMsg(err));
    }
  };

  if (error && !project) {
    return (
      <>
        <div className="alert">{error}</div>
        <Link to="/">Back to projects</Link>
      </>
    );
  }
  if (!project) return <p className="muted">Loading...</p>;

  const isOwner = project.owner === user.id;
  const selected = issues.find((i) => i._id === selectedId);

  return (
    <>
      <Link to="/" className="muted">← All projects</Link>
      <div className="page-head">
        <div>
          <span className="tag">{project.key}</span>
          <h2>{project.name}</h2>
          <p className="muted">{project.description}</p>
        </div>
        <button className="btn" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Hide form' : '+ New issue'}
        </button>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="stats">
        {STATUSES.map((s) => (
          <div key={s} className="stat">
            <div className="stat-num">{stats.byStatus[s] || 0}</div>
            <div className="muted">{s}</div>
          </div>
        ))}
        {PRIORITIES.map((p) => (
          <div key={p} className="stat">
            <div className="stat-num">{stats.byPriority[p] || 0}</div>
            <div className="muted">{p} priority</div>
          </div>
        ))}
      </div>

      <div className="card">
        <strong>Members:</strong> {project.members.map((m) => m.name).join(', ')}
        {isOwner && (
          <form className="row" onSubmit={addMember} style={{ marginTop: 8 }}>
            <input type="email" placeholder="Add member by email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} required />
            <button className="btn secondary">Add member</button>
          </form>
        )}
        {memberMsg && <p className="muted">{memberMsg}</p>}
      </div>

      {showForm && (
        <IssueForm
          projectId={projectId}
          members={project.members}
          onCreated={() => {
            setShowForm(false);
            loadIssues();
          }}
        />
      )}

      <div className="card row filters">
        <input name="search" placeholder="Search title..." value={filters.search} onChange={onFilter} />
        <select name="priority" value={filters.priority} onChange={onFilter}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select name="type" value={filters.type} onChange={onFilter}>
          <option value="">All types</option>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select name="assignee" value={filters.assignee} onChange={onFilter}>
          <option value="">Everyone</option>
          {project.members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
        </select>
      </div>

      <div className="board">
        {STATUSES.map((s) => {
          const list = issues.filter((i) => i.status === s);
          return (
            <div key={s} className="column">
              <h4>{s} <span className="muted">({list.length})</span></h4>
              {list.length === 0 && <p className="muted small">No issues</p>}
              {list.map((i) => (
                <IssueCard key={i._id} issue={i} projectKey={project.key} onOpen={setSelectedId} />
              ))}
            </div>
          );
        })}
      </div>

      {selected && (
        <IssueModal
          issue={selected}
          project={project}
          onClose={() => setSelectedId(null)}
          onChanged={loadIssues}
        />
      )}
    </>
  );
}