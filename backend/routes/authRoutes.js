const router = require('express').Router();
const c = require('../controllers/authController');
const { authenticate } = require('../middlewares/authMiddleware');
const { loginRateLimit } = require('../middlewares/rateLimitMiddleware');

router.post('/login', loginRateLimit, c.loginRules, c.login);
router.post('/logout', authenticate, c.logout);
router.get('/me', authenticate, c.me);

module.exports = router;
