const crypto = require('crypto');
const env = require('../config/env');

// NFR2: TOTP secrets are stored encrypted (AES-256-GCM).
function key() {
  const hex = env.totpEncKey;
  if (!/^[0-9a-f]{64}$/i.test(hex)) {
    throw new Error('TOTP_ENC_KEY must be 64 hex characters (run npm run gen:keys)');
  }
  return Buffer.from(hex, 'hex');
}

function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, data].map((b) => b.toString('base64')).join('.');
}

function decrypt(payload) {
  const [iv, tag, data] = String(payload).split('.').map((s) => Buffer.from(s, 'base64'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

module.exports = { encrypt, decrypt };
