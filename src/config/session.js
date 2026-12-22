const session = require('express-session');
const MongoStore = require('connect-mongo');
const env = require('./env');

// FR2 / NFR1: server-side sessions in MongoDB, httpOnly + SameSite cookies.
function buildSession({ store } = {}) {
  return session({
    name: 'bouncer.sid',
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: store !== undefined ? store : MongoStore.create({ mongoUrl: env.mongoUri, collectionName: 'sessions' }),
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProd,
      maxAge: 1000 * 60 * 60 * 8, // 8 hours
    },
  });
}

module.exports = { buildSession };
