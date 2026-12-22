const router = require('express').Router();
const ah = require('../utils/asyncHandler');
const dev = require('../controllers/devController');

router.get('/login-as', ah(dev.loginAs));

module.exports = router;
