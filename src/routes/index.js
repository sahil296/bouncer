const router = require('express').Router();

router.get('/health', (req, res) => res.json({ ok: true }));
router.get('/', (req, res) => res.render('home'));

module.exports = router;
