// Event Explorer: Tina (FR9). Live dashboard: Sahil (FR10).
const LoginEvent = require('../models/LoginEvent');

async function showEvents(req, res) {
  // TODO(Tina): filter by req.query.email, req.query.ip, req.query.decision; add paging.
  const events = await LoginEvent.find({}).sort({ createdAt: -1 }).limit(50).lean();
  res.render('admin/events', { events, query: req.query });
}

function showDashboard(req, res) {
  res.render('admin/dashboard');
}

module.exports = { showEvents, showDashboard };
