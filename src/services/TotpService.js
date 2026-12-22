// Owner: Sahil (FR6)
const { authenticator } = require('otplib');
const QRCode = require('qrcode');
const { encrypt, decrypt } = require('../utils/crypto');

authenticator.options = { window: 1 };

function generateSecret() {
  return authenticator.generateSecret();
}

async function qrDataUrl(email, secret) {
  const uri = authenticator.keyuri(email, 'Bouncer', secret);
  return QRCode.toDataURL(uri);
}

/**
 * Verify a code and block replay.
 * @returns {number|null} the time step used, or null if invalid/replayed
 */
function verify(code, encryptedSecret, lastStep = 0) {
  const secret = decrypt(encryptedSecret);
  const delta = authenticator.checkDelta(String(code || '').trim(), secret);
  if (delta === null) return null;
  const step = Math.floor(Date.now() / 30000) + delta;
  if (step <= lastStep) return null;
  return step;
}

module.exports = { generateSecret, qrDataUrl, verify, encrypt };
