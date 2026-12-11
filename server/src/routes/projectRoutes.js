const router = require('express').Router();
const { body } = require('express-validator');
const protect = require('../middleware/auth');
const projectMember = require('../middleware/projectMember');
const validate = require('../middleware/validate');
const {
  createProject, listProjects, getProject, addMember,
} = require('../controllers/projectController');
const { getStats } = require('../controllers/issueController');

router.use(protect);

router
  .route('/')
  .get(listProjects)
  .post(
    [
      body('name').trim().notEmpty().withMessage('Project name is required').isLength({ max: 80 }),
      body('key').trim().matches(/^[A-Za-z]{2,5}$/).withMessage('Key must be 2-5 letters'),
      body('description').optional().isLength({ max: 500 }),
    ],
    validate,
    createProject
  );

router.get('/:projectId', projectMember, getProject);

router.post(
  '/:projectId/members',
  projectMember,
  [body('email').trim().isEmail().withMessage('Valid email is required').toLowerCase()],
  validate,
  addMember
);

router.get('/:projectId/stats', projectMember, getStats);
router.use('/:projectId/issues', projectMember, require('./issueRoutes'));

module.exports = router;