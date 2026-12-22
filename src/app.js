const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const locals = require('./middleware/locals');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Builds the Express app. Kept separate from server.js so tests can import it without a DB.
function createApp({ sessionMiddleware }) {
  const app = express();

  app.set('views', path.join(__dirname, 'views'));
  app.set('view engine', 'ejs');
  app.set('trust proxy', env.isProd ? 1 : false);

  app.use(helmet({ contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:'] } } }));
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());
  app.use(cookieParser());
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(sessionMiddleware);
  app.use(locals);

  app.use('/', require('./routes/index'));
  app.use('/', require('./routes/auth'));
  app.use('/totp', require('./routes/totp'));
  app.use('/security', require('./routes/security'));
  app.use('/admin', require('./routes/admin'));
  if (env.nodeEnv === 'development') app.use('/dev', require('./routes/dev'));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
