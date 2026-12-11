const router = require('express').Router({ mergeParams: true });
const { body, query } = require('express-validator');
const validate = require('../middleware/validate');
const { STATUSES, PRIORITIES, TYPES } = require('../utils/constants');
const {
  createIssue, listIssues, getIssue, updateIssue, changeStatus, deleteIssue,
} = require('../controllers/issueController');

const listRules = [
  query('status').optional().isIn(STATUSES),
  query('priority').optional().isIn(PRIORITIES),
  query('type').optional().isIn(TYPES),
  query('assignee').optional().isMongoId(),
  query('search').optional().isString().isLength({ max: 100 }),
];

const createRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 120 }),
  body('description').optional().isLength({ max: 2000 }),
  body('type').optional().isIn(TYPES).withMessage(`Type must be one of: ${TYPES.join(', ')}`),
  body('priority').optional().isIn(PRIORITIES).withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),
  body('assignee').optional({ nullable: true }).isMongoId().withMessage('Invalid assignee id'),
];

const updateRules = [
  body('title').optional().trim().notEmpty().isLength({ max: 120 }),
  body('description').optional().isLength({ max: 2000 }),
  body('type').optional().isIn(TYPES),
  body('priority').optional().isIn(PRIORITIES),
  body('assignee').optional({ nullable: true }).isMongoId(),
];

router.route('/').get(listRules, validate, listIssues).post(createRules, validate, createIssue);
router.route('/:issueId').get(getIssue).put(updateRules, validate, updateIssue).delete(deleteIssue);
router.patch(
  '/:issueId/status',
  [body('status').isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`)],
  validate,
  changeStatus
);
router.use('/:issueId/comments', require('./commentRoutes'));

module.exports = router;