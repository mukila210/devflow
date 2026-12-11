const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

module.exports = asyncHandler(async (req, res, next) => {
  const project = await Project.findOne({
    _id: req.params.projectId,
    members: req.user._id,
  });
  if (!project) throw new AppError('Project not found', 404);
  req.project = project;
  next();
});