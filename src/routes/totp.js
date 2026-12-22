const router = require('express').Router();
const ah = require('../utils/asyncHandler');
const { requireLogin } = require('../middleware/auth');
const totp = require('../controllers/totpController');

router.get('/setup', requireLogin, ah(totp.showSetup));
router.post('/setup', requireLogin, ah(totp.postSetup));
router.get('/challenge', totp.showChallenge);
router.post('/challenge', ah(totp.postChallenge));

module.exports = router;
