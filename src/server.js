const http = require('http');
const { Server } = require('socket.io');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { buildSession } = require('./config/session');
const { createApp } = require('./app');
const geo = require('./services/GeoService');
const events = require('./services/EventService');

async function main() {
  await connectDB();
  await geo.init();

  const sessionMiddleware = buildSession();
  const app = createApp({ sessionMiddleware });
  const server = http.createServer(app);

  // FR10: Socket.io shares the Express session; only admins join the 'admins' room.
  const io = new Server(server);
  io.engine.use(sessionMiddleware);
  io.on('connection', (socket) => {
    const sess = socket.request.session;
    if (sess && sess.role === 'admin') socket.join('admins');
    else socket.disconnect(true);
  });
  events.attachIO(io);

  server.listen(env.port, () => console.log(`[bouncer] http://localhost:${env.port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
