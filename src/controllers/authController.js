// Owner: Ajinkya (FR1, FR2, FR4 wiring, NFR1). Register page breach check: Catherine (FR3).
const { GENERIC_LOGIN_ERROR } = require('../utils/messages'); // eslint-disable-line no-unused-vars

function showLogin(req, res) {
  res.render('login', { error: null, msg: req.query.msg || null });
}

async function postLogin(req, res) {
  // TODO(Ajinkya) — login pipeline (SRS 6.1). Steps:
  // 1. Validate email + password present.
  // 2. Find user; bcrypt.compare. On failure: EventService.logEvent(req, {email, decision:'fail'})
  //    and render login with GENERIC_LOGIN_ERROR (status 401).
  // 3. Build ctx { user, ip: getClientIp(req), country: geo.country(ip),
  //    deviceId: DeviceService.readDeviceId(req), passwordBreached: await BreachService.isBreached(password) }
  // 4. const result = await new RiskEngine().evaluate(ctx)
  // 5. block     -> logEvent(...'block') and render GENERIC_LOGIN_ERROR (401) — same as wrong password
  //    challenge -> req.session.pendingLogin = { userId, attempts: 0, reason: result.signals }; redirect /totp/challenge
  //    allow     -> req.session.regenerate(), set userId/role/email, rememberDevice, logEvent 'allow', redirect '/'
  res.status(501).render('login', { error: 'Login not implemented yet (FR2 — Ajinkya)', msg: null });
}

function showRegister(req, res) {
  res.render('register', { error: null, warning: null });
}

async function postRegister(req, res) {
  // TODO(Ajinkya): validate fields, reject duplicate email, bcrypt hash (cost 12), create user.
  // TODO(Catherine): before creating, const breached = await BreachService.isBreached(password)
  //   true  -> re-render with an explanation (FR3)
  //   null  -> continue but show warning "breach check was skipped" (NFR5)
  // Then: seed user.knownCountries with geo.country(ip), log the user in, redirect to /totp/setup (Sahil).
  res.status(501).render('register', { error: 'Registration not implemented yet (FR1 — Ajinkya)', warning: null });
}

function logout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('bouncer.sid');
    res.redirect('/login');
  });
}

module.exports = { showLogin, postLogin, showRegister, postRegister, logout };
