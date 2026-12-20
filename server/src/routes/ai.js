const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/aiController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { describeSchema, breakdownSchema } = require('../validators');

router.use(auth);
router.use(rateLimit({ windowMs: 60 * 1000, max: 20, message: { message: 'Too many AI requests. Wait a minute.' } }));

router.post('/describe', validate(describeSchema), c.describe);
router.post('/breakdown', validate(breakdownSchema), c.breakdown);

module.exports = router;
