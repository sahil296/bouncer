const router = require('express').Router();
const ah = require('../utils/asyncHandler');
const { loginLimiter } = require('../middleware/rateLimit');
const auth = require('../controllers/authController');

router.get('/login', auth.showLogin);
router.post('/login', loginLimiter, ah(auth.postLogin));
router.get('/register', auth.showRegister);
router.post('/register', ah(auth.postRegister));
router.post('/logout', auth.logout);

module.exports = router;
