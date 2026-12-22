// FR11: role-based access.
function requireLogin(req, res, next) {
  if (req.session && req.session.userId) return next();
  return res.redirect('/login');
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.session || !req.session.userId) return res.redirect('/login');
    if (req.session.role !== role) return res.status(403).render('error', { status: 403, message: 'Forbidden' });
    return next();
  };
}

module.exports = { requireLogin, requireRole };
