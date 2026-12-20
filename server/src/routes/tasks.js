const router = require('express').Router();
const c = require('../controllers/taskController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createTaskSchema, updateTaskSchema, listQuerySchema } = require('../validators');

router.use(auth); // every task route is private

router.get('/stats', c.stats); // must be declared before /:id
router.route('/').get(validate(listQuerySchema, 'query'), c.list).post(validate(createTaskSchema), c.create);
router.route('/:id').get(c.get).patch(validate(updateTaskSchema), c.update).delete(c.remove);

module.exports = router;
