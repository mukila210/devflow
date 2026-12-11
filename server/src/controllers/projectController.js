const Project = require('../models/Project');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.createProject = asyncHandler(async (req, res) => {
  const { name, description, key } = req.body;
  const project = await Project.create({
    name,
    description,
    key,
    owner: req.user._id,
    members: [req.user._id],
  });
  res.status(201).json({ success: true, project });
});

exports.listProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ members: req.user._id }).sort('-createdAt');
  res.json({ success: true, count: projects.length, projects });
});

exports.getProject = asyncHandler(async (req, res) => {
  const project = await req.project.populate('members', 'name email');
  res.json({ success: true, project });
});

exports.addMember = asyncHandler(async (req, res) => {
  if (!req.project.owner.equals(req.user._id)) {
    throw new AppError('Only the project owner can add members', 403);
  }
  const user = await User.findOne({ email: req.body.email });
  if (!user) throw new AppError('No user with that email', 404);

  await req.project.updateOne({ $addToSet: { members: user._id } });
  res.json({ success: true, message: `${user.name} added to project` });
});