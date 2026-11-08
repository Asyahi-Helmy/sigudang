
const router = require('express').Router();
const c = require('../controllers/authController');
const { setupRateLimit } = require('../middlewares/ratelimitMiddleware');

router.get('/status', c.setupStatus);

router.post(
    '/admin',
    setupRateLimit,
    c.setupAdminRules,
    c.createFirstAdmin
);

module.exports = router;
