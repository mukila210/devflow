const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { listComments, addComment } = require('../controllers/commentController');

router.get('/', listComments);
router.post(
  '/',
  [body('text').trim().notEmpty().withMessage('Comment text is required').isLength({ max: 1000 })],
  validate,
  addComment
);

module.exports = router;