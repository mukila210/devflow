const Issue = require('../models/Issue');
const Comment = require('../models/Comment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const findIssue = async (req) => {
  const issue = await Issue.findOne({ _id: req.params.issueId, project: req.project._id });
  if (!issue) throw new AppError('Issue not found', 404);
  return issue;
};

exports.listComments = asyncHandler(async (req, res) => {
  const issue = await findIssue(req);
  const comments = await Comment.find({ issue: issue._id }).populate('author', 'name').sort('createdAt');
  res.json({ success: true, count: comments.length, comments });
});

exports.addComment = asyncHandler(async (req, res) => {
  const issue = await findIssue(req);
  const comment = await Comment.create({ issue: issue._id, author: req.user._id, text: req.body.text });
  await comment.populate('author', 'name');
  res.status(201).json({ success: true, comment });
});