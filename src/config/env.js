require('dotenv').config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 3000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bouncer',
  sessionSecret: process.env.SESSION_SECRET || 'dev-session-secret',
  deviceCookieSecret: process.env.DEVICE_COOKIE_SECRET || 'dev-device-secret',
  totpEncKey: process.env.TOTP_ENC_KEY || '',
  loginLimit: Number(process.env.LOGIN_LIMIT || 10),
  loginWindowMin: Number(process.env.LOGIN_WINDOW_MIN || 15),
  geoDbPath: process.env.GEO_DB_PATH || 'data/dbip-country-lite.mmdb',
};

if (env.isProd && (env.sessionSecret.startsWith('dev') || !env.totpEncKey)) {
  throw new Error('Set SESSION_SECRET, DEVICE_COOKIE_SECRET and TOTP_ENC_KEY in production');
}

module.exports = env;
