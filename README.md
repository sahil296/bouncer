# Bouncer

Risk-based login protection for Express apps. Every sign-in gets a 0–100 risk score, and Bouncer then **allows** it, asks for a **one-time code** (TOTP), or **blocks** it. Admins watch every decision on a live dashboard.

SIT725 Applied Software Engineering · T3 2026 group project.

**Stack:** Node.js 20+, Express 4, MongoDB + Mongoose, Socket.io, EJS views, Jest. Everything is free; no paid APIs.

---

## Contents

1. [Quick start](#1-quick-start)
2. [Who owns what](#2-who-owns-what)
3. [How a login flows through the code](#3-how-a-login-flows-through-the-code)
4. [Folder map](#4-folder-map)
5. [File-by-file reference](#5-file-by-file-reference)
6. [Shared helpers: use these, don't rewrite them](#6-shared-helpers-use-these-dont-rewrite-them)
7. [Project status: done vs to do](#7-project-status-done-vs-to-do)
8. [Testing](#8-testing)
9. [Git workflow](#9-git-workflow)
10. [Rules](#10-rules)

---

## 1. Quick start

Choose either Docker or native development. Both use the same source code and independent local databases.

```bash
git clone https://github.com/sahil296/bouncer.git
cd bouncer
```

Follow the Git workflow in section 9 and use a branch containing the Docker files if choosing Option A.

### Option A — Docker setup (recommended)

**Prerequisites:** Git, Docker Desktop (running in Linux container mode) with Docker Compose, and internet access for the initial build. No separate Node.js or MongoDB installation is required.

**1. Create the environment file** (only if it does not already exist).

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

**2. Build the image.** Node.js 22, npm dependencies and the DB-IP Lite GeoIP database are prepared automatically.

```bash
docker compose build
```

**3. Generate security keys.**

```bash
docker compose run --rm --no-deps app npm run gen:keys
```

Paste the generated `SESSION_SECRET`, `DEVICE_COOKIE_SECRET` and `TOTP_ENC_KEY` into `.env`. Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD`. Keep `NODE_ENV=development` for local development and `PORT=3000` for the default Docker port mapping. Docker Compose overrides `MONGO_URI` with `mongodb://mongo:27017/bouncer`.

Never commit `.env`. Retain your keys between restarts.

**4. Start and verify the containers.**

```bash
docker compose up -d
docker compose ps
docker compose logs app
```

Wait for the following startup messages before continuing:

```text
[db] connected
[geo] DB-IP Lite loaded
[bouncer] http://localhost:3000
```

**5. Initialize the administrator account** (once per local database, or when intentionally resetting it).

```bash
docker compose exec app npm run seed:admin
```

**6. Open** http://localhost:3000 and run the tests:

```bash
docker compose exec app npm test
```

#### Docker development commands

| Command | Purpose |
|---|---|
| `docker compose up -d` | Start application and database |
| `docker compose down` | Stop and remove containers, retaining data |
| `docker compose ps` | Check container status |
| `docker compose logs -f app` | Follow application logs |
| `docker compose restart` | Restart containers |
| `docker compose up -d --build` | Rebuild after source code changes |
| `docker compose exec app npm test` | Run Jest tests |
| `docker compose exec app npm run seed:admin` | Create or reset administrator |

MongoDB data is retained in the `mongo_data` named volume. **Do not run `docker compose down -v` unless you intend to delete the local database.**

The application is published on `127.0.0.1:3000`; MongoDB is not published to the host. Automatic source reload is not enabled in this Docker setup. Rebuild after editing code. The GeoIP database is cached in the image; it does not download on every startup. To refresh it, run `docker compose build --no-cache app` followed by `docker compose up -d`. The build requires the monthly DB-IP download to be available.

### Option B — Native setup

**Prerequisites:** Git, Node.js 20+ (22 recommended), npm and MongoDB (local or a free MongoDB Atlas cluster).

**1. Install dependencies.**

```bash
npm install
```

**2. Create `.env`** using the Windows or macOS/Linux copy command in Option A (only if it does not exist).

**3. Generate security keys.**

```bash
npm run gen:keys
```

Paste the three generated secrets into `.env` and configure your local administrator credentials.

**4. Configure MongoDB.** Ensure MongoDB is running and set `MONGO_URI` in `.env`. For a local instance:

```ini
MONGO_URI=mongodb://127.0.0.1:27017/bouncer
```

**5. Optional geo file.** Download the free DB-IP Lite country file into `data/` (steps in `data/README.md`). Without it the app still runs, but every country is `null`, so the new-country signal never fires.

**6. Initialize the administrator and start the server.**

```bash
npm run seed:admin
npm run dev
```

Open http://localhost:3000. Run `npm test` in another terminal.

| Script | What it does |
|---|---|
| `npm run dev` | Starts the server with nodemon (restarts on file change) |
| `npm start` | Starts the server with plain node |
| `npm test` | Runs every test in `tests/` |
| `npm run gen:keys` | Prints `SESSION_SECRET`, `DEVICE_COOKIE_SECRET`, `TOTP_ENC_KEY` |
| `npm run seed:admin` | Creates or resets the admin user |

### Shared development notes

- Choose either setup; do not run both on port 3000 simultaneously.
- Keep `.env`, downloaded GeoIP files and `node_modules` out of Git.
- Use the development-only login route below only in your local environment.


**Testing before login works.** Until FR2 is merged, get a session with the **dev-only** route:

```
http://localhost:3000/dev/login-as?email=admin@bouncer.local
```

It only exists when `NODE_ENV=development`, and it gets deleted before final submission.

**Faking an IP on localhost.** Every local request comes from `127.0.0.1`, which has no country. In development, send an `X-Test-IP` header to pretend to be somewhere else (production ignores it):

```bash
curl -X POST http://localhost:3000/login -H "X-Test-IP: 1.128.0.1" -d "email=a@b.com&password=x"
```

Each fake IP also gets its own rate-limit bucket, so the team doesn't lock each other out.

---

## 2. Who owns what

Search the code for `TODO(YourName)` to find every place you need to work.

| Member | Role | FRs | Start in these files |
|---|---|---|---|
| **Sahil** | Scrum Master, Technical Lead | FR5, FR6, FR10, FR11 | `services/RiskEngine.js`, `services/TotpService.js`, `controllers/totpController.js`, `public/js/dashboard.js` |
| **Ajinkya** | Backend Developer (Authentication) | FR1, FR2, FR4 | `controllers/authController.js` (`postRegister`, `postLogin`) |
| **Catherine** | Full-Stack Developer (Breach Detection) | FR3 | `services/BreachService.js`, breach part of `postRegister`, `views/register.ejs` |
| **Tarandeep** | Frontend Developer (User Experience) | FR7, FR8 | `controllers/securityController.js`, `views/security.ejs`, new `/reset` page |
| **Tina** | Full-Stack Developer, Project Coordinator | FR9 | `controllers/adminController.js` (`showEvents`), `views/admin/events.ejs` |

---

## 3. How a login flows through the code

Every login runs through one pipeline (SRS section 6.1):

```
Browser  POST /login
  │
  ├─ routes/auth.js ───────────► middleware/rateLimit.js  (FR4: 429 after 10 tries / 15 min per IP)
  │
  └─ controllers/authController.postLogin  (Ajinkya)
        1. find user + bcrypt.compare        ── wrong? → EventService.logEvent('fail') → GENERIC error (401)
        2. build ctx:
             ip        = utils/ip.getClientIp(req)
             country   = services/GeoService.country(ip)
             deviceId  = services/DeviceService.readDeviceId(req)
             breached  = services/BreachService.isBreached(password)      (Catherine)
        3. services/RiskEngine.evaluate(ctx) → { score, signals, decision }  (Sahil)
        4. decision:
             allow     → new session, rememberDevice, logEvent('allow'), redirect /
             challenge → session.pendingLogin, redirect /totp/challenge
             block     → logEvent('block'), SAME generic error as a wrong password (401)

Browser  POST /totp/challenge
  └─ controllers/totpController.postChallenge  (Sahil)
        TotpService.verify(code) → ok: new session, rememberDevice, logEvent('challenge')
                                 → wrong 5 times: cancel, generic error

Every logEvent() → saves to MongoDB loginEvents → Socket.io 'login-event' → admin Live Dashboard
```

Risk bands live in `src/config/risk.js`: **under 30 allow · 30–79 code check · 80+ block.**

| Signal | Points | Example |
|---|---|---|
| `newDevice` | +30 | No valid signed device cookie |
| `newCountry` | +30 | Country not in `user.knownCountries` |
| `recentFailures` | +20 | 3+ failed logins on this account in 15 min |
| `breachedPassword` | +25 | Correct password is in Pwned Passwords |

A new laptop in a new country scores 60, so the user gets a code check. Adding recent failures takes it to 80, which blocks.

---

## 4. Folder map

```
bouncer/
├── src/
│   ├── server.js            Entry point: connects MongoDB, loads geo file, starts HTTP + Socket.io
│   ├── app.js               Builds the Express app (middleware + routes). Tests import this.
│   ├── config/              Settings: env vars, DB, sessions, risk weights
│   ├── middleware/          Runs before controllers: login/role checks, rate limit, errors
│   ├── routes/              URL → controller mapping, one file per feature
│   ├── controllers/         Reads the request, calls services, renders a page
│   ├── services/            Business logic: risk engine, breach check, TOTP, devices, events, geo
│   ├── models/              Mongoose schemas: User, Device, LoginEvent
│   ├── utils/               Small helpers: IP, encryption, messages, async wrapper
│   └── views/               EJS pages (partials/ = shared header, nav, footer)
├── public/                  Static files served as-is: css/style.css, js/dashboard.js
├── tests/                   Jest tests
├── scripts/                 gen-keys.js, seed-admin.js
├── data/                    DB-IP Lite .mmdb goes here (not committed)
├── Dockerfile               Docker application image and GeoIP download
├── docker-compose.yml       Application and MongoDB services
├── .dockerignore            Docker build exclusions
├── .github/                 CI workflow (runs tests on every PR) + PR template
└── .env.example             Copy to .env. Never commit .env.
```

**MVC rule:** route → controller → service → model. Routes contain no logic, controllers stay thin, and real logic goes in services.

---

## 5. File-by-file reference

Status key: ✅ done · 🟡 partly done · ⬜ stub (TODO)

### `src/config/`

| File | Exports | What it does | Status |
|---|---|---|---|
| `env.js` | `env` object | Loads `.env` and gives defaults (`port`, `mongoUri`, secrets, `loginLimit`, `geoDbPath`, `isProd`). Refuses to start in production with dev secrets. | ✅ |
| `db.js` | `connectDB()` | Connects Mongoose to `MONGO_URI`. | ✅ |
| `session.js` | `buildSession({ store })` | express-session stored in MongoDB (`sessions` collection). Cookie `bouncer.sid`: httpOnly, SameSite=lax, secure in production, 8 h. | ✅ |
| `risk.js` | config object | **The only place** for risk weights, thresholds (30 / 80), the recent-failure window, and the max TOTP attempts (5). | ✅ |

### `src/middleware/`

| File | Exports | What it does | Status |
|---|---|---|---|
| `auth.js` | `requireLogin`, `requireRole(role)` | `requireLogin` redirects to `/login` if there's no session. `requireRole('admin')` returns **403** for non-admins (FR11). | ✅ |
| `rateLimit.js` | `loginLimiter` | FR4: limits `POST /login` per client IP (`LOGIN_LIMIT` per `LOGIN_WINDOW_MIN`) and returns a 429 page. | ✅ |
| `locals.js` | middleware | Puts `currentUser` (`id`, `role`, `email`) into every view. | ✅ |
| `errorHandler.js` | `notFound`, `errorHandler` | 404 page, and a 500 page that logs the error. | ✅ |

### `src/models/`

| Model | Key fields | Used for |
|---|---|---|
| `User` | `email` (unique), `passwordHash`, `role` (`user`/`admin`), `totpSecret` (encrypted), `totpEnabled`, `lastTotpStep` (stops code replay), `recoveryCodes` (bcrypt hashes), `knownCountries`, `mustResetPassword` | Accounts |
| `Device` | `userId`, `deviceId`, `userAgent`, `firstSeen`, `lastSeen` (unique on `userId` + `deviceId`) | `newDevice` signal |
| `LoginEvent` | `userId`, `email`, `ip`, `country`, `userAgent`, `signals[]`, `score`, `decision` (`allow`/`challenge`/`block`/`fail`/`totp_fail`), `createdAt` | Security Centre, Event Explorer, dashboard. **Auto-deleted after 90 days** (TTL index, NFR2). |

`sessions` is managed by connect-mongo. Don't make a model for it.

### `src/services/`

| File | Function | What it does | Owner | Status |
|---|---|---|---|---|
| `RiskEngine.js` | `new RiskEngine(config?)` | Class; uses `config/risk.js` by default. | Sahil | ✅ |
| | `evaluate(ctx)` → `{ score, signals, decision, ms }` | Runs every signal, adds weights (capped at 100), picks a decision, and times itself (NFR4). If `user.mustResetPassword`, "allow" becomes "challenge" (FR8). | Sahil | ✅ |
| | `decide(score)` | Score → `'allow' \| 'challenge' \| 'block'`. | Sahil | ✅ |
| | `newDevice(ctx)` | Should be true if there's no valid device cookie or the device isn't known for this user. | Sahil | ⬜ |
| | `newCountry(ctx)` | Should be true if `ctx.country` isn't in `user.knownCountries`. | Sahil | ⬜ |
| | `recentFailures(ctx)` | Should count `fail` events for the user in the last 15 min (≥ 3 → true). | Sahil | ⬜ |
| | `breachedPassword(ctx)` | True if `ctx.passwordBreached === true`. | Sahil | ✅ |
| `BreachService.js` | `isBreached(password)` → `true \| false \| null` | FR3: k-anonymity check against Pwned Passwords. Only the 5-character SHA-1 prefix leaves the server. `null` means "check skipped" (API down) and registration continues with a warning (NFR5). **Currently always returns `false`.** | Catherine | ⬜ |
| `TotpService.js` | `generateSecret()` | New base32 TOTP secret. | Sahil | ✅ |
| | `qrDataUrl(email, secret)` | QR code image (data URL) for the authenticator app. | Sahil | ✅ |
| | `verify(code, encryptedSecret, lastStep)` → `step \| null` | Decrypts the secret, checks the code (±1 step), and rejects reused codes. Save the returned `step` to `user.lastTotpStep`. | Sahil | ✅ |
| | `encrypt(plain)` | Re-export of `utils/crypto.encrypt` for saving secrets. | Sahil | ✅ |
| `DeviceService.js` | `readDeviceId(req)` | Reads the signed `bouncer.did` cookie. Returns the device ID, or `null` if it's missing or tampered with. | Sahil | ✅ |
| | `rememberDevice(req, res, user)` | Saves or updates the Device record and sets the signed cookie (1 year). **Call only after a login fully succeeds.** | Sahil | ✅ |
| | `sign(value)` / `unsign(signed)` | HMAC signing with a timing-safe compare. | Sahil | ✅ |
| `EventService.js` | `logEvent(req, { user, email, decision, score, signals })` | Saves a `LoginEvent` (fills in IP, country and user agent itself) **and** broadcasts it to the admin dashboard. Call it on **every** login outcome. | Shared | ✅ |
| | `attachIO(io)` | Called once by `server.js`. | Shared | ✅ |
| `GeoService.js` | `init()` | Loads `data/dbip-country-lite.mmdb` at startup (warns if missing). | Shared | ✅ |
| | `country(ip)` → `"AU" \| null` | ISO country code. `null` for localhost, private IPs, or a missing file. | Shared | ✅ |

### `src/controllers/`

| File | Function | Route | What it does | Owner | Status |
|---|---|---|---|---|---|
| `authController.js` | `showLogin` | `GET /login` | Renders the login page (shows the "secured" notice after "Not me"). | Ajinkya | ✅ |
| | `postLogin` | `POST /login` | Full login pipeline (section 3). Steps are written in the TODO. **Returns 501 for now.** | Ajinkya | ⬜ |
| | `showRegister` | `GET /register` | Renders the register page. | Ajinkya | ✅ |
| | `postRegister` | `POST /register` | Validate → breach check → bcrypt (cost 12) → save with `knownCountries` seeded → log in → `/totp/setup`. **Returns 501 for now.** | Ajinkya + Catherine | ⬜ |
| | `logout` | `POST /logout` | Destroys the session and clears the cookie. | Ajinkya | ✅ |
| `totpController.js` | `showSetup` | `GET /totp/setup` | Generate a secret, keep it in `session.pendingTotpSecret`, show the QR code. | Sahil | ⬜ |
| | `postSetup` | `POST /totp/setup` | Verify the first code, save the encrypted secret, generate 8 recovery codes (shown once). | Sahil | ⬜ |
| | `showChallenge` | `GET /totp/challenge` | Shows the code page with the reasons it was asked for (NFR3). Redirects if there's no pending login. | Sahil | ✅ |
| | `postChallenge` | `POST /totp/challenge` | Verify the code, max 5 tries, then new session → `/` or `/reset`. | Sahil | ⬜ |
| `securityController.js` | `showCentre` | `GET /security` | Lists the user's last 20 sign-ins (FR7). Active sessions list still to add. | Tarandeep | 🟡 |
| | `postNotMe` | `POST /security/not-me` | FR8: delete all the user's sessions, set `mustResetPassword`, log out. **Returns 501 for now.** | Tarandeep | ⬜ |
| `adminController.js` | `showEvents` | `GET /admin/events` | Shows the latest 50 events. Filters (email, IP, decision) and paging still to add (FR9). | Tina | 🟡 |
| | `showDashboard` | `GET /admin/dashboard` | Renders the live dashboard page (FR10). | Sahil | ✅ |
| `devController.js` | `loginAs` | `GET /dev/login-as?email=` | **Development only.** Logs you in as any existing user. **Delete before submission.** | Sahil | ✅ |

### `src/routes/`

| File | Mounted at | Routes | Protection |
|---|---|---|---|
| `index.js` | `/` | `GET /health` (JSON `{ ok: true }`), `GET /` | none |
| `auth.js` | `/` | `GET/POST /login`, `GET/POST /register`, `POST /logout` | `loginLimiter` on `POST /login` |
| `totp.js` | `/totp` | `GET/POST /setup`, `GET/POST /challenge` | `requireLogin` on setup |
| `security.js` | `/security` | `GET /`, `POST /not-me` | `requireLogin` |
| `admin.js` | `/admin` | `GET /events`, `GET /dashboard` | `requireRole('admin')` on all |
| `dev.js` | `/dev` | `GET /login-as` | only mounted when `NODE_ENV=development` |

### `src/utils/`

| File | Exports | What it does |
|---|---|---|
| `ip.js` | `getClientIp(req)` | The client IP. In development, `X-Test-IP` overrides it. **Always use this, never `req.ip`.** |
| `crypto.js` | `encrypt(text)`, `decrypt(payload)` | AES-256-GCM with `TOTP_ENC_KEY` (64 hex chars). Used for TOTP secrets (NFR2). |
| `messages.js` | `GENERIC_LOGIN_ERROR` | `'Invalid email or password.'`: the **only** message for a wrong password, unknown email or blocked login (NFR1). |
| `asyncHandler.js` | `asyncHandler(fn)` | Wraps async controllers so errors reach the error handler. Routes already use it as `ah(...)`. |

### `src/views/` (EJS)

| View | Page | Variables it expects | Owner |
|---|---|---|---|
| `partials/head.ejs`, `nav.ejs`, `foot.ejs` | Shared layout; nav changes for logged-in users and admins | `title`, `currentUser` | Shared |
| `home.ejs` | Home | none | Shared |
| `login.ejs` | Log in | `error`, `msg` | Ajinkya |
| `register.ejs` | Register | `error`, `warning` | Catherine |
| `totp-setup.ejs` | Authenticator setup | `qr`, `error` | Sahil |
| `code.ejs` | Code check, with the reason shown | `reason` (signal names), `error` | Sahil |
| `security.ejs` | Security Centre + "Not me" button | `events`, `sessions` | Tarandeep |
| `admin/events.ejs` | Event Explorer with filter form | `events`, `query` | Tina |
| `admin/dashboard.ejs` | Live counters + feed | none (data comes over Socket.io) | Sahil |
| `error.ejs` | 403 / 404 / 429 / 500 | `status`, `message` | Shared |

### `public/`

| File | What it does |
|---|---|
| `css/style.css` | All styles. Decision colours use the classes `.allow`, `.challenge`, `.block`, `.fail`. |
| `js/dashboard.js` | Socket.io client: listens for `login-event`, adds it to the feed (keeps 100), updates the counters (FR10). |

### `src/server.js` and `src/app.js`

- **`app.js` → `createApp({ sessionMiddleware })`** sets up helmet, body parsing, cookies, static files, session, `locals`, every route, then 404/500 handling. It doesn't connect to MongoDB, so tests can use it directly.
- **`server.js`** runs `connectDB()` → `GeoService.init()` → builds the app → starts Socket.io with the **same session**. Only sockets whose session role is `admin` join the `admins` room; everyone else is disconnected. Then it calls `EventService.attachIO(io)` and listens on `PORT`.

---

## 6. Shared helpers: use these, don't rewrite them

```js
const { getClientIp } = require('../utils/ip');
const { GENERIC_LOGIN_ERROR } = require('../utils/messages');
const { logEvent } = require('../services/EventService');
const geo = require('../services/GeoService');
const { readDeviceId, rememberDevice } = require('../services/DeviceService');
const { isBreached } = require('../services/BreachService');
const RiskEngine = require('../services/RiskEngine');

// log any login outcome (also updates the live dashboard)
await logEvent(req, { user, decision: 'allow', score, signals });

// starting a logged-in session: always regenerate the ID first (NFR1)
req.session.regenerate((err) => {
  req.session.userId = user._id.toString();
  req.session.role = user.role;
  req.session.email = user.email;
  // ...
});
```

The session keys `userId`, `role` and `email` are what `requireLogin`, `requireRole`, `locals` and the Socket.io check read. Use exactly these names.

---

## 7. Project status: done vs to do

**Done (the skeleton):** config, MongoDB sessions, role checks (FR11), rate limiting (FR4), all models with the 90-day TTL, event logging + live broadcast, geo lookup, signed device cookie, TOTP encrypt/verify/anti-replay, risk engine structure and bands, all pages, dashboard client, CI, and 13 passing tests.

**To do, by owner:**

| Owner | Task | File |
|---|---|---|
| Ajinkya | `postRegister`: validation, duplicate check, bcrypt, seed `knownCountries` | `controllers/authController.js` |
| Ajinkya | `postLogin`: the full pipeline from section 3 | `controllers/authController.js` |
| Catherine | `isBreached()` with a 1 s timeout and padding | `services/BreachService.js` |
| Catherine | Breach check + warning in `postRegister` and `register.ejs` | `controllers/authController.js`, `views/register.ejs` |
| Sahil | Three signals: `newDevice`, `newCountry`, `recentFailures` | `services/RiskEngine.js` |
| Sahil | TOTP setup, recovery codes, challenge verification | `controllers/totpController.js` |
| Tarandeep | Active sessions list in the Security Centre | `controllers/securityController.js`, `views/security.ejs` |
| Tarandeep | `postNotMe` | `controllers/securityController.js` |
| Tarandeep | **`/reset` page (missing):** a forced password change after "Not me". Only allowed when `req.session.totpVerified` is true. Needs a route, controller and view. | new `routes/reset.js`, `controllers/resetController.js`, `views/reset.ejs` |
| Tina | Filters (email, IP, decision) + paging | `controllers/adminController.js`, `views/admin/events.ejs` |
| Everyone | Unit tests for your own feature | `tests/` |
| Sahil | Delete `devController.js` and `routes/dev.js` before submission | — |

---

## 8. Testing

### Native testing

```bash
npm test                          # all tests
npx jest tests/riskEngine.test.js # one file
```

### Docker testing

```bash
docker compose exec app npm test
docker compose exec app npx jest tests/riskEngine.test.js
```

Both environments run the same Jest suites.

### Test coverage

| Test file | Covers |
|---|---|
| `app.test.js` | `/health`, login page renders, admin route redirects when logged out, 404 |
| `riskEngine.test.js` | Band edges (29 / 30 / 60 / 80), breached signal, `mustResetPassword` forces a code |
| `crypto.test.js` | TOTP secret encrypts and decrypts |
| `deviceService.test.js` | Signed cookie verifies; a tampered cookie is rejected |

Tests don't need MongoDB. Use `createApp()` with an in-memory session, as `app.test.js` does. Name new tests `<feature>.test.js`.

---

## 9. Git workflow

- `main`: submitted, working code. Nobody pushes to it directly.
- `develop`: integration branch. Every PR targets this.
- One branch per Trello card: `feature/fr3-breach-check`, `feature/fr8-not-me`, …

```bash
git checkout develop && git pull
git checkout -b feature/fr3-breach-check
# small commits: "FR3: add range API call with 1s timeout"
git push -u origin feature/fr3-breach-check
# open a PR into develop, link the Trello card, get 1 review, tests must be green
```

---

## 10. Rules

- No secrets in Git. `.env` is ignored. Add new variables to `.env.example`.
- No paid APIs or services.
- Risk weights only in `config/risk.js`.
- Wrong password, unknown email and blocked login all show `GENERIC_LOGIN_ERROR`.
- Set the device cookie only after a full successful login.
- Use `getClientIp(req)`, never `req.ip`.
- Keep code in the right layer: route → controller → service → model.
