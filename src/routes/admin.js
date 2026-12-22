const router = require('express').Router();
const ah = require('../utils/asyncHandler');
const { requireRole } = require('../middleware/auth');
const admin = require('../controllers/adminController');

router.use(requireRole('admin')); // FR11
router.get('/events', ah(admin.showEvents));
router.get('/dashboard', admin.showDashboard);

module.exports = router;
