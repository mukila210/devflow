const mongoose = require('mongoose');
const { STATUSES, PRIORITIES, TYPES } = require('../utils/constants');

const issueSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    number: { type: Number, required: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    type: { type: String, enum: TYPES, default: 'Task' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Todo' },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

issueSchema.index({ project: 1, number: 1 }, { unique: true });
issueSchema.index({ project: 1, status: 1 });

module.exports = mongoose.model('Issue', issueSchema);