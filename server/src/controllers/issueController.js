const Issue = require('../models/Issue');
const Project = require('../models/Project');
const Comment = require('../models/Comment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { TRANSITIONS } = require('../utils/constants');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const populateIssue = (q) => q.populate('assignee', 'name email').populate('reporter', 'name email');

const assertMember = (project, userId) => {
  if (userId && !project.members.some((m) => m.equals(userId))) {
    throw new AppError('Assignee must be a project member', 400);
  }
};

const findIssue = async (req) => {
  const issue = await Issue.findOne({ _id: req.params.issueId, project: req.project._id });
  if (!issue) throw new AppError('Issue not found', 404);
  return issue;
};

exports.createIssue = asyncHandler(async (req, res) => {
  const { title, description, type, priority, assignee } = req.body;
  assertMember(req.project, assignee);
  const p = await Project.findByIdAndUpdate(req.project._id, { $inc: { issueCounter: 1 } }, { returnDocument: 'after' });
  const issue = await Issue.create({
    project: req.project._id,
    number: p.issueCounter,
    title, description, type, priority,
    assignee: assignee || null,
    reporter: req.user._id,
  });
  res.status(201).json({ success: true, issue });
});

exports.listIssues = asyncHandler(async (req, res) => {
  const { status, priority, type, assignee, search } = req.query;
  const filter = { project: req.project._id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (type) filter.type = type;
  if (assignee) filter.assignee = assignee;
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };
  const issues = await populateIssue(Issue.find(filter).sort('-createdAt'));
  res.json({ success: true, count: issues.length, issues });
});

exports.getIssue = asyncHandler(async (req, res) => {
  const issue = await populateIssue(
    Issue.findOne({ _id: req.params.issueId, project: req.project._id })
  );
  if (!issue) throw new AppError('Issue not found', 404);
  res.json({ success: true, issue });
});

exports.updateIssue = asyncHandler(async (req, res) => {
  const issue = await findIssue(req);
  const { title, description, type, priority, assignee } = req.body;
  if (assignee !== undefined) assertMember(req.project, assignee);
  if (title !== undefined) issue.title = title;
  if (description !== undefined) issue.description = description;
  if (type !== undefined) issue.type = type;
  if (priority !== undefined) issue.priority = priority;
  if (assignee !== undefined) issue.assignee = assignee || null;
  await issue.save();
  res.json({ success: true, issue });
});

exports.changeStatus = asyncHandler(async (req, res) => {
  const issue = await findIssue(req);
  const next = req.body.status;
  if (!TRANSITIONS[issue.status].includes(next)) {
    throw new AppError(
      `Cannot move from "${issue.status}" to "${next}". Allowed: ${TRANSITIONS[issue.status].join(', ')}`,
      400
    );
  }
  issue.status = next;
  await issue.save();
  res.json({ success: true, issue });
});

exports.deleteIssue = asyncHandler(async (req, res) => {
  const issue = await findIssue(req);
  const isOwner = req.project.owner.equals(req.user._id);
  const isReporter = issue.reporter.equals(req.user._id);
  if (!isOwner && !isReporter) {
    throw new AppError('Only the reporter or project owner can delete this issue', 403);
  }
  await Comment.deleteMany({ issue: issue._id });
  await issue.deleteOne();
  res.json({ success: true, message: 'Issue deleted' });
});

exports.getStats = asyncHandler(async (req, res) => {
  const match = { project: req.project._id };
  const group = (field) => [{ $match: match }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }];
  const [byStatus, byPriority] = await Promise.all([
    Issue.aggregate(group('status')),
    Issue.aggregate(group('priority')),
  ]);
  const toObj = (arr) => Object.fromEntries(arr.map((x) => [x._id, x.count]));
  res.json({ success: true, byStatus: toObj(byStatus), byPriority: toObj(byPriority) });
});