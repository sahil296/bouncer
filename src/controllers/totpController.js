// Owner: Sahil (FR6)
const riskConfig = require('../config/risk'); // eslint-disable-line no-unused-vars

async function showSetup(req, res) {
  // TODO(Sahil): generate secret, keep it in req.session.pendingTotpSecret, render QR via TotpService.qrDataUrl
  res.render('totp-setup', { qr: null, error: null });
}

async function postSetup(req, res) {
  // TODO(Sahil): verify first code against the pending secret, save encrypted secret,
  // set totpEnabled, generate 8 recovery codes (show once), redirect '/'
  res.status(501).render('totp-setup', { qr: null, error: 'TOTP setup not implemented yet' });
}

function showChallenge(req, res) {
  if (!req.session.pendingLogin) return res.redirect('/login');
  res.render('code', { error: null, reason: req.session.pendingLogin.reason || [] });
}

async function postChallenge(req, res) {
  // TODO(Sahil): TotpService.verify(code, user.totpSecret, user.lastTotpStep)
  // wrong -> attempts++, after riskConfig.totp.maxAttempts cancel pendingLogin + generic error
  // ok    -> save lastTotpStep, session.regenerate, set userId/role/email + totpVerified,
  //          rememberDevice, logEvent 'challenge', redirect mustResetPassword ? '/reset' : '/'
  res.status(501).render('code', { error: 'Code check not implemented yet', reason: [] });
}

module.exports = { showSetup, postSetup, showChallenge, postChallenge };
