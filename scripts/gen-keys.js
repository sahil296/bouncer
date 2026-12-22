// Prints fresh secrets to paste into .env
const crypto = require('crypto');
console.log(`SESSION_SECRET=${crypto.randomBytes(32).toString('hex')}`);
console.log(`DEVICE_COOKIE_SECRET=${crypto.randomBytes(32).toString('hex')}`);
console.log(`TOTP_ENC_KEY=${crypto.randomBytes(32).toString('hex')}`);
