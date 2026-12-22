// Owner: Tarandeep (FR7, FR8)
const LoginEvent = require('../models/LoginEvent');

async function showCentre(req, res) {
  // FR7: last 20 sign-ins. TODO(Tarandeep): add active sessions list from the sessions collection.
  const events = await LoginEvent.find({ userId: req.session.userId })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  res.render('security', { events, sessions: [] });
}

async function postNotMe(req, res) {
  // TODO(Tarandeep) FR8:
  // 1. delete every session of this user from the 'sessions' collection
  //    (mongoose.connection.collection('sessions').deleteMany({ session: { $regex: `"userId":"${id}"` } })
  // 2. User.updateOne({ _id }, { mustResetPassword: true })
  // 3. destroy current session, redirect '/login?msg=secured'
  res.status(501).send('Not me not implemented yet (FR8 — Tarandeep)');
}

module.exports = { showCentre, postNotMe };
