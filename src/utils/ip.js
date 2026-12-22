const env = require('../config/env');

// Dev only: send an X-Test-IP header to fake the client IP (tests the country signal on localhost).
// Production always ignores it.
function getClientIp(req) {
  if (!env.isProd) {
    const testIp = req.get && req.get('X-Test-IP');
    if (testIp) return testIp.trim();
  }
  return req.ip;
}

module.exports = { getClientIp };
