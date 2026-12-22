const router = require('express').Router();
const ah = require('../utils/asyncHandler');
const { requireLogin } = require('../middleware/auth');
const security = require('../controllers/securityController');

router.get('/', requireLogin, ah(security.showCentre));
router.post('/not-me', requireLogin, ah(security.postNotMe));

module.exports = router;
