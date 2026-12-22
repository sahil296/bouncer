// Shared by everyone: save a login event and broadcast it to admins (FR5, FR10).
const LoginEvent = require('../models/LoginEvent');
const { getClientIp } = require('../utils/ip');
const geo = require('./GeoService');

let io = null;
function attachIO(socketServer) { io = socketServer; }

/**
 * logEvent(req, { user, email, decision, score, signals })
 */
async function logEvent(req, { user = null, email = '', decision, score = 0, signals = [] }) {
  const ip = getClientIp(req);
  const event = await LoginEvent.create({
    userId: user ? user._id : null,
    email: (user && user.email) || email,
    ip,
    country: geo.country(ip),
    userAgent: req.get('User-Agent') || '',
    signals,
    score,
    decision,
  });

  if (io) io.to('admins').emit('login-event', event.toObject());
  return event;
}

module.exports = { logEvent, attachIO };
