// DEVELOPMENT ONLY — lets the team test their pages before login (FR2) is finished.
// Only mounted when NODE_ENV=development. Delete this file before final submission.
const User = require('../models/User');

async function loginAs(req, res) {
  const user = await User.findOne({ email: String(req.query.email || '').toLowerCase() });
  if (!user) return res.status(404).send('No such user. Run npm run seed:admin first.');
  req.session.regenerate((err) => {
    if (err) return res.status(500).send(err.message);
    req.session.userId = user._id.toString();
    req.session.role = user.role;
    req.session.email = user.email;
    res.redirect(user.role === 'admin' ? '/admin/dashboard' : '/security');
  });
}

module.exports = { loginAs };
