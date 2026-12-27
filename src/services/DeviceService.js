// Owner: Sahil — signed device cookie used by the newDevice signal.
const crypto = require('crypto');
const env = require('../config/env');
const Device = require('../models/Device');

const COOKIE = 'bouncer.did';

function sign(value) {
  const mac = crypto.createHmac('sha256', env.deviceCookieSecret).update(value).digest('base64url');
  return `${value}.${mac}`;
}

function unsign(signed) {
  // cookie-parser turns "j:{...}" cookies into objects, so accept strings only.
  if (typeof signed !== 'string' || !signed.includes('.')) return null;
  const value = signed.slice(0, signed.lastIndexOf('.'));
  const expected = sign(value);
  const a = Buffer.from(signed);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? value : null;
}

function readDeviceId(req) {
  return unsign(req.cookies && req.cookies[COOKIE]);
}

// Call ONLY after a login fully succeeds (password + code if asked).
async function rememberDevice(req, res, user) {
  const deviceId = readDeviceId(req) || crypto.randomUUID();
  await Device.updateOne(
    { userId: user._id, deviceId },
    { $set: { lastSeen: new Date(), userAgent: req.get('User-Agent') || '' }, $setOnInsert: { firstSeen: new Date() } },
    { upsert: true }
  );
  res.cookie(COOKIE, sign(deviceId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    maxAge: 1000 * 60 * 60 * 24 * 365,
  });
}

module.exports = { readDeviceId, rememberDevice, sign, unsign };
