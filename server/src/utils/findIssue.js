const Issue = require('../models/Issue');
const AppError = require('./AppError');

module.exports = async (req) => {
  const issue = await Issue.findOne({ _id: req.params.issueId, project: req.project._id });
  if (!issue) throw new AppError('Issue not found', 404);
  return issue;
};
