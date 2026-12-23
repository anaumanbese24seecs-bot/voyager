# Voyager — Wellness Travel Planner (MERN)

Voyager is a full-stack wellness-travel planner for solo travellers. It combines editorial destination discovery, resort/spa/activity booking requests, a personal itinerary with budget and weather, map-based place discovery, multi-channel reminders and an administrator dashboard.

The final interface is Rabia's retro-coastal refinement of the original Voyager identity: cream paper surfaces, editorial serif display type, postcard imagery, the Voyager Atlas destination pages and the My Voyages / Trip Planner layouts. The existing MERN APIs, authentication, protected routes and booking/trip logic sit underneath the redesign.

- **Front end:** React 18, JavaScript (JSX), React Router 6, Axios, Context API, Vite 6
- **Back end:** Node.js, Express 4, JWT authentication, bcryptjs password hashing
- **Database:** MongoDB with Mongoose 8
- **Assignment 3 additions:** browser push (web-push/VAPID), a background reminder scheduler, optional TomTom live-traffic routing, completed-trip and completed-booking review gating, and a profile-level budget preference
- **Repository:** <https://github.com/anaumanbese24seecs-bot/voyager>
- **Branches merged into `main`:** `amina-backend`, `amina-frontend`, `mahnoor-database`, `ui-redesign`

---

## Contents

- [What the application does](#what-the-application-does)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Demo accounts](#demo-accounts)
- [Running the application](#running-the-application)
- [Deployment](#deployment)
- [Feature tour](#feature-tour)
- [External services and fallbacks](#external-services-and-fallbacks)
- [Scripts](#scripts)
- [Documentation](#documentation)
- [Known limitations](#known-limitations)

---

## What the application does

| Area | Capability |
| --- | --- |
| Public discovery | Home, About, the Voyager Atlas destinations, Destination details, Resorts & stays, Resort & Spa landing page, Spa & Wellness, Activities, Guides, Contact, Privacy and Terms |
| Accounts | Register, log in/out, forgot-password form, JWT session, profile editing, travel preferences, alert channels, password change |
| Trips | My Voyages, Create Trip and Trip Planner with destination, dates, accommodation, budget and notes |
| Itinerary | Timeline grouped by day, add/edit/cancel/remove items, automatic items from bookings, per-day weather |
| Bookings | Availability-checked spa/activity slots, resort room requests, canal-safe cancellation, external booking log, calendar export |
| Budget | Server-calculated budget totals, remaining amount and category breakdown |
| Map discovery | Nearby restaurants, cafés, attractions, parks, walks and more; filters for category, budget, diet, rating, distance and open-now; map view; save place; add to trip |
| Reminders | In-app notifications, calendar `.ics` downloads, browser push (VAPID), optional WhatsApp templates, a background delivery scheduler with retries and per-channel status, traffic- and weather-aware departure advice with change detection |
| Reviews | Create/edit/delete reviews for resorts, spas, activities, destinations, places and completed trips; server-side eligibility gating; live rating recalculation |
| Budget preference | Profile-level minimum/maximum budget used to pre-fill new trips, kept separate from each trip's own budget |
| Admin | Dashboard statistics, CRUD for all catalogue resources, booking status management, user role management, review moderation, contact-message inbox |
| Reliability | Labelled demonstration data when external APIs are unavailable; validation and consistent API errors |

---

## Project structure

```
voyager/
├── client/                     # React single-page application (Vite 6)
│   ├── public/images/          # Localised prototype + catalogue imagery
│   ├── public/fonts/           # Redesign display fonts
│   ├── public/sw.js            # Push-only service worker
│   ├── src/
│   │   ├── api/                # Axios instance and helpers
│   │   ├── components/         # Layout, navigation, cards, dialogs, maps, UI
│   │   │   └── voyages/        # Redesigned Atlas cards/search components
│   │   ├── context/            # Auth and toast providers
│   │   ├── data/               # Editorial Atlas destination content
│   │   ├── hooks/              # Data loading, saved places and add-to-trip helpers
│   │   ├── pages/              # Public, traveller and admin pages
│   │   ├── utils/              # Formatting, itinerary and date helpers
│   │   ├── App.jsx             # Route map
│   │   ├── index.css           # Original prototype styles (preserved)
│   │   ├── extension.css       # Styles added for the MERN features
│   │   └── voyages.css         # Redesigned editorial UI
│   └── vite.config.js          # Dev server + /api proxy to port 5000
├── server/                     # Express REST API
│   ├── scripts/
│   │   ├── smoke-test.mjs      # Read-only API smoke test
│   │   └── acceptance-test.mjs  # 32-check end-to-end API acceptance suite
│   └── src/
│       ├── config/             # Environment and MongoDB connection
│       ├── controllers/        # Request handlers
│       ├── middleware/         # Auth, validation and error handling
│       ├── models/             # Mongoose models
│       ├── routes/             # REST route definitions
│       ├── seed/seed.js        # Repeatable demo-data seed
│       ├── services/           # Availability, budget, weather, traffic, push, WhatsApp, scheduler, ICS, notifications
│       ├── utils/              # Shared helpers
│       ├── app.js              # Express application
│       └── server.js           # HTTP server bootstrap
├── database/
│   └── README.md               # Seed script, sample data and reset instructions
├── docs/
│   ├── API.md                  # REST API reference
│   ├── TESTING.md              # Test plan and manual checklist
│   ├── FEATURE-COVERAGE.md     # Requirement-to-implementation mapping
│   ├── ASSIGNMENT-3-COMPLIANCE.md
│   ├── TEST-RESULTS.md
│   ├── TEAM-CONTRIBUTIONS.md
│   ├── DATABASE-SCHEMA.md
│   ├── DATABASE.md             # Database-focused handoff documentation
│   ├── DYNAMIC-FUNCTIONALITY.md
│   └── submission/             # Assignment 3 report, editable source and screenshots
├── Voyager_Frontend_UI_Backend_Handoff.docx  # UI redesign and integration brief
└── README.md
```

The original `Voyager_Assignment_2_Submission` folder and the Assignment 1 document are left untouched as source material.

---

## Prerequisites

- Node.js 18 or newer (developed on Node 24)
- npm 9 or newer
- MongoDB 6 or newer, running locally or an accessible MongoDB Atlas connection string

The application runs fully without paid API keys. OpenStreetMap, OSRM and Open-Meteo are free. Live traffic (TomTom), WhatsApp delivery (Meta) and browser push are optional integrations: when their credentials are absent the UI labels the channel honestly and falls back to working in-app reminders. Browser-push keys can be generated locally with no account.

---

## Installation

### 1. Start MongoDB

Use a local service or run it directly:

```bash
mongod --dbpath <path-to-your-data-directory>
```

The default connection string is `mongodb://127.0.0.1:27017/voyager`.

### 2. Install dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 3. Configure the API

Copy `server/.env.example` to `server/.env` and adjust at least `MONGODB_URI` and `JWT_SECRET`:

```bash
cd server
copy .env.example .env        # Windows
# cp .env.example .env       # macOS / Linux
```

Optional integrations (all documented in `.env.example`):

| Variable(s) | Purpose | Behaviour when unset |
| --- | --- | --- |
| `TOMTOM_API_KEY` | Live traffic-aware route times | OSRM route estimate, explicitly labelled as not live traffic |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Browser push delivery | Push channel marked skipped; in-app reminders still work |
| `WHATSAPP_ENABLED`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_TEMPLATE_NAME` | Meta WhatsApp template messages | Channel marked skipped, never claimed as sent |
| `SCHEDULER_ENABLED`, `SCHEDULER_INTERVAL_MS` | Background reminder delivery | Scheduler disabled when `SCHEDULER_ENABLED=false` |

Generate a VAPID pair with:

```bash
cd server
npx web-push generate-vapid-keys
```

Do not commit `server/.env`; only `.env.example` is tracked.

### 4. Seed the database

```bash
cd server
npm run seed
```

The seed is destructive for Voyager collections only. It recreates demo accounts, 4 destinations, 4 resorts, 12 bookable experiences, 3 guides, demonstration places, an upcoming traveller trip with bookings and itinerary items, **a completed trip with completed-booking review eligibility**, reviews and one contact message. Seeded dates are relative to the moment you run the seed, so reseed before a live demonstration.

### 5. Optional client configuration

The client uses a Vite proxy (`/api` → `http://localhost:5000`) in development, so no client environment file is required. If the API is hosted elsewhere, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

---

## Demo accounts

These exist only in a local database created by `npm run seed`. For fuller or hosted demo data use `npm run seed:demo` ([guide](docs/EMAIL-SETUP.md#5-demo-data)), which reads its passwords from environment variables.

| Role | Email | Password |
| --- | --- | --- |
| Traveller | `traveler@voyager.example` | `Traveler123!` |
| Administrator | `admin@voyager.example` | `Admin123!` |

New accounts can also be created through the registration page. The admin role can only be granted through the database seed or the administrator dashboard; the client never elevates its own role.

The seeded traveller also owns a **completed** trip (“Hunza Spring Reset”) with a completed activity booking, so the completed-trip and completed-booking review rules can be demonstrated immediately.

---

## Running the application

Two terminals are required in development.

**Terminal 1 — API:**

```bash
cd server
npm run dev
```

The API listens on `http://localhost:5000`. Health check: `http://localhost:5000/api/health`.

**Terminal 2 — React app:**

```bash
cd client
npm run dev
```

Open `http://localhost:5173`.

For a production-style client build:

```bash
cd client
npm run build
npm run preview
```

The Express API can be started with `npm start` in `server`.

---

## Deployment

The site runs on Render's free plan: <https://voyager-travel.onrender.com> (API: <https://voyager-wqif.onrender.com/api>). The first request after a quiet period can take about a minute. See [`docs/EMAIL-SETUP.md`](docs/EMAIL-SETUP.md) for every environment variable, Gmail setup and going live.

For a production-style deployment:

1. Create a MongoDB Atlas cluster (or another hosted MongoDB instance) and set `MONGODB_URI` on the API host.
2. Deploy `server/` to a Node host such as Render, Railway or Fly.io. Use `npm ci` and `npm start`, and set at least `PORT`, `MONGODB_URI`, `JWT_SECRET` and `CLIENT_URL`. Add `TOMTOM_API_KEY`, `VAPID_*` and `WHATSAPP_*` only when those optional channels are wanted.
3. Build the client with `npm ci && npm run build` in `client/`, then serve `client/dist` from a static host such as Netlify, Vercel or Cloudflare Pages. Set `VITE_API_URL` to the deployed API's `/api` URL **before** building.
4. Use HTTPS for both origins. Browser push and service workers require a secure context, and the API's CORS configuration must include the deployed client origin in `CLIENT_URL`.
5. Run `npm run seed:catalogue`, or `npm run seed:demo` for demo data. Never run `npm run seed` there: it wipes data and refuses any database that is not local.

Deployment limitations:

- Browser push, WhatsApp delivery and TomTom live traffic remain credential-gated even in a deployment. Without keys, the UI and API label those channels as skipped or as an OSRM estimate.
- Email needs Gmail API credentials. There is no online payment or third-party booking sync.
- The free server sleeps, so an hourly GitHub Actions job runs the reminders.

---

## Feature tour

### Guest

- Browse every public page without an account.
- Filter destinations, resorts and experiences by search, price, rating and tags.
- View live/demo weather and map data.
- Use the contact form (stored in MongoDB and visible in the admin inbox).
- Use Explore Nearby with read-only fallbacks; saving and adding to a trip prompt for login.

### Traveller

1. Log in with the demo traveller account.
2. Open **My Voyages** to see the seeded Pakistan Wellness Retreat or use **Create Trip**.
3. Open the **Trip Planner** for the day-by-day timeline, weather, budget breakdown and calendar export.
4. Add a spa or activity from its detail page, choose a date and available slot, optionally attach it to a trip, and confirm.
5. Request a resort stay with check-in/check-out dates; room availability is checked again by the server.
6. Record an external booking (flight, train, tour) from **Bookings**.
7. Manage reminders in **Notifications**: mark read, dismiss, download the calendar file, review per-channel delivery status, and enable/test browser push for the current device.
8. Edit profile, travel preferences, profile-level budget and reminder channels in **Profile**; change the password there too.
9. Leave or edit reviews from resort/spa/activity/destination pages. Service reviews require a completed booking; trip reviews require the trip to belong to you and to have ended.
10. Explore **Nearby**, filter by dietary needs and budget, save places and add them to the trip.

### Administrator

1. Log in with the demo admin account and open **Admin** from the user menu (or `/admin`).
2. Review dashboard statistics and recent activity.
3. Create, edit and delete destinations, resorts, spa services, activities, places and guides.
4. Change booking statuses; travellers see the update in their notifications.
5. Change user roles or deactivate accounts.
6. Moderate reviews and update or delete contact messages.

---

## External services and fallbacks

All integrations are server-side; no credentials or third-party calls are exposed to the browser.

| Service | Used for | Fallback |
| --- | --- | --- |
| OpenStreetMap Overpass API | Nearby restaurants, cafés, attractions, parks and viewpoints | Clearly labelled demonstration places with fictional ratings/prices |
| OpenStreetMap Nominatim | Geocoding destination and place searches | Coordinates already stored on seeded destinations/places |
| OSRM public routing | Route duration for departure advice | No departure-advice notification; the rest of the app continues normally |
| Open-Meteo | Current weather and daily forecast for trips and destinations | Labelled demonstration forecast; pages keep working |
| TomTom Routing API (optional) | Live traffic delay for departure advice | OSRM route estimate, explicitly labelled “without traffic data” |
| Web Push + VAPID (optional) | Browser push reminders via a service worker | Push channel marked skipped; in-app and calendar channels remain |
| WhatsApp Business API (optional) | Approved template reminders | Channel recorded as `skipped` with an explanation; never claimed as sent |

Set `EXTERNAL_APIS_ENABLED=false` in `server/.env` to force demonstration weather/place fallbacks (useful for offline demos).

Email delivery is intentionally not configured. Email is recorded as an unavailable/skipped channel rather than pretending a message was sent.

### Traffic note

Without `TOMTOM_API_KEY`, departure advice uses OSRM route duration plus a weather-based buffer and says so explicitly. It is never described as live traffic. With a TomTom key, the server requests `traffic=true` and records the live traffic delay and provider in the notification metadata.

### Browser push

The client registers `public/sw.js`, which handles only `push` and `notificationclick` events; it does not cache application assets. The notification centre calls `GET /api/notifications/push/public-key` and `POST /api/notifications/push/subscribe` after permission is granted. Delivery failures are recorded and retried by the scheduler; expired endpoints (404/410) are removed automatically.

### Background scheduler

`server/src/services/notificationScheduler.js` runs inside the API process (no extra worker required for this assignment). It processes due notifications every `SCHEDULER_INTERVAL_MS`, tracks attempts and final status per channel, and stops after three failed attempts. Notifications are deduplicated with a unique `dedupeKey`, so repeated syncs do not create duplicates.

On Render's free plan the process sleeps, so `.github/workflows/reminders.yml` calls `POST /api/internal/reminders/run` every hour. It creates upcoming reminders for every traveller and sends what is due.

### Email

Email goes through the Gmail API over HTTPS. Booking and reminder emails are saved in `emailmessages` with a unique key, so each event is emailed once, and are marked `sent` only after Gmail accepts them. Setup: [`docs/EMAIL-SETUP.md`](docs/EMAIL-SETUP.md).

### WhatsApp integration path

To enable WhatsApp delivery, set `WHATSAPP_ENABLED=true` and provide `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` and an approved `WHATSAPP_TEMPLATE_NAME`. The server then calls the Meta Graph API template endpoint. If credentials are missing or Meta rejects the call, the channel is marked `skipped`/`failed` with the provider message; it is never recorded as delivered.

---

## Scripts

| Location | Command | Purpose |
| --- | --- | --- |
| `server` | `npm run dev` | Start the API with nodemon |
| `server` | `npm start` | Start the API with Node |
| `server` | `npm run seed` | Wipe and reseed a **local** database |
| `server` | `npm run seed:demo` | Add demo data safely; dry run unless `--confirm=<database>` is given |
| `server` | `npm run users:verify-existing` | Mark older accounts as verified; dry run by default |
| `server` | `npm run email:test -- you@example.com` | Send one real test email |
| `server` | `npm test` | Automated tests on a throwaway local database, with Google mocked |
| `server` | `npm run test:smoke` | Run the read-only API smoke test against a running, seeded API |
| `server` | `npm run test:acceptance` | Run the 32-test acceptance suite (creates and cleans up temporary records) |
| `client` | `npm run dev` | Start the Vite dev server |
| `client` | `npm run build` | Production build into `client/dist` |
| `client` | `npm run preview` | Preview the production build |

The smoke test accepts `BASE_URL`, `SMOKE_TRAVELLER_EMAIL`, `SMOKE_TRAVELLER_PASSWORD`, `SMOKE_ADMIN_EMAIL` and `SMOKE_ADMIN_PASSWORD` environment variables.

---

## Documentation

- [`docs/EMAIL-SETUP.md`](docs/EMAIL-SETUP.md) — Gmail, environment variables, reminders, demo data and going live
- [`docs/API.md`](docs/API.md) — endpoint reference, authentication, payloads and errors
- [`docs/TESTING.md`](docs/TESTING.md) — automated smoke test plus a role-by-role manual checklist
- [`docs/FEATURE-COVERAGE.md`](docs/FEATURE-COVERAGE.md) — how Assignment 1 requirements and Assignment 2 design intent map to the implementation
- [`docs/ASSIGNMENT-3-COMPLIANCE.md`](docs/ASSIGNMENT-3-COMPLIANCE.md) — rubric-by-rubric compliance and honest gaps
- [`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md) — actual executed test results
- [`docs/TEAM-CONTRIBUTIONS.md`](docs/TEAM-CONTRIBUTIONS.md) — verified contribution record
- [`docs/DATABASE-SCHEMA.md`](docs/DATABASE-SCHEMA.md) — collections, fields and relationships
- [`docs/DATABASE.md`](docs/DATABASE.md) — database handoff notes for collections, indexes and relationships
- [`docs/DYNAMIC-FUNCTIONALITY.md`](docs/DYNAMIC-FUNCTIONALITY.md) — browser → API → MongoDB data flows
- [`Voyager_Frontend_UI_Backend_Handoff.docx`](Voyager_Frontend_UI_Backend_Handoff.docx) — UI redesign brief and backend integration scope
- [`docs/submission/`](docs/submission/) - report PDF, editable source, screenshots and diagrams
  - [`Voyager_Assignment_3_Report.pdf`](docs/submission/Voyager_Assignment_3_Report.pdf) - final 6-page report
  - [`report/index.html`](docs/submission/report/index.html) - editable report source

---

## Known limitations

- **No online payments.** Bookings are requests recorded in the database.
- **No third-party booking sync.** External bookings are logged manually, matching the assignment assumption that Skyscanner/Bookkaro/TicketWala expose no sync API.
- **Email needs Gmail API credentials.** Without them it is recorded as skipped.
- **Times are shown in Pakistan time (PKT)**, including for tours abroad.
- **WhatsApp requires approved Meta credentials.** Without them the channel is marked skipped and the app remains fully usable.
- **Live traffic requires a TomTom key.** Without it departure advice uses an OSRM route estimate and labels it as such.
- **Browser push requires VAPID keys and browser permission.** The server returns `skipped` when no subscription or keys exist; in-app reminders always remain.
- **Hosted reminders run hourly**, so they can be up to about an hour late.
- **Demonstration place data replaces live places during outages.** Demonstration records are visibly labelled in the UI and API.
- **Maps require network access for tiles.** The rest of the itinerary still works without them.
- **Destination discovery mixes editorial and database content.** The Atlas includes curated editorial destinations plus records added through the admin catalogue; not every card has a MongoDB destination record.
- **The client bundle is 645 kB (190 kB gzip).** Vite reports the advisory over-500 kB warning; code-splitting is future work.
- **Two client dependency audit advisories remain.** `npm audit` reports one moderate and one high advisory in the current dependency tree.
