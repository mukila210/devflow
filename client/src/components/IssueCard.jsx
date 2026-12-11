export default function IssueCard({ issue, projectKey, onOpen }) {
  return (
    <div className="issue-card" onClick={() => onOpen(issue._id)}>
      <div className="issue-top">
        <span className="muted">{projectKey}-{issue.number}</span>
        <span className={`pill ${issue.priority.toLowerCase()}`}>{issue.priority}</span>
      </div>
      <div className="issue-title">{issue.title}</div>
      <div className="issue-bottom">
        <span className="tag">{issue.type}</span>
        <span className="muted">{issue.assignee ? issue.assignee.name : 'Unassigned'}</span>
      </div>
    </div>
  );
}