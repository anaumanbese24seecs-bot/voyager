# Voyager — Wellness Travel Planner (MERN)

Voyager is a full-stack wellness-travel planner for solo travellers. It combines editorial destination discovery, resort/spa/activity booking requests, a personal itinerary with budget and weather, map-based place discovery, multi-channel reminders and an administrator dashboard.

The visual design intentionally preserves the original Voyager front-end prototype (layout, typography, colour palette, imagery, cards, motion and responsive behaviour). All new functionality is layered on top of that design system.

- **Front end:** React 18, JavaScript (JSX), React Router 6, Axios, Context API, Vite
- **Back end:** Node.js, Express 4, JWT authentication, bcryptjs password hashing
- **Database:** MongoDB with Mongoose 8

---

## Contents

- [What the application does](#what-the-application-does)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Demo accounts](#demo-accounts)
- [Running the application](#running-the-application)
- [Feature tour](#feature-tour)
- [External services and fallbacks](#external-services-and-fallbacks)
- [Scripts](#scripts)
- [Documentation](#documentation)
- [Known limitations](#known-limitations)

---

## What the application does

| Area | Capability |
| --- | --- |
| Public discovery | Home, About, Destinations, Destination details, Resorts & stays, Resort & Spa landing page, Spa & Wellness, Activities, Guides, Contact, Privacy and Terms |
| Accounts | Register, log in/out, JWT session, profile editing, travel preferences, alert channels, password change |
| Trips | Create/edit/delete trips with destination, dates, accommodation, budget and notes |
| Itinerary | Timeline grouped by day, add/edit/cancel/remove items, automatic items from bookings, per-day weather |
| Bookings | Availability-checked spa/activity slots, resort room requests, canal-safe cancellation, external booking log, calendar export |
| Budget | Server-calculated budget totals, remaining amount and category breakdown |
| Map discovery | Nearby restaurants, cafés, attractions, parks, walks and more; filters for category, budget, diet, rating, distance and open-now; map view; save place; add to trip |
| Reminders | In-app notifications, calendar `.ics` downloads, email/WhatsApp channel records, weather-aware departure advice |
| Reviews | Create/edit/delete reviews for resorts, spas, activities, destinations and places; live rating recalculation |
| Admin | Dashboard statistics, CRUD for all catalogue resources, booking status management, user role management, review moderation, contact-message inbox |
| Reliability | Labelled demonstration data when external APIs are unavailable; validation and consistent API errors |

---

## Project structure

```
voyager/
├── client/                     # React single-page application (Vite)
│   ├── public/images/          # Localised prototype + catalogue imagery
│   ├── src/
│   │   ├── api/                # Axios instance and helpers
│   │   ├── components/         # Layout, navigation, cards, dialogs, maps, UI
│   │   ├── context/            # Auth and toast providers
│   │   ├── hooks/              # Data loading and add-to-trip helpers
│   │   ├── pages/              # Public, traveller and admin pages
│   │   ├── utils/              # Formatting and date helpers
│   │   ├── App.jsx             # Route map
│   │   ├── index.css           # Original prototype styles (preserved)
│   │   └── extension.css       # Styles added for the MERN features
│   └── vite.config.js          # Dev server + /api proxy to port 5000
├── server/                     # Express REST API
│   ├── scripts/smoke-test.mjs  # Read-only API smoke test
│   └── src/
│       ├── config/             # Environment and MongoDB connection
│       ├── controllers/        # Request handlers
│       ├── middleware/         # Auth, validation and error handling
│       ├── models/             # Mongoose models
│       ├── routes/             # REST route definitions
│       ├── seed/seed.js        # Repeatable demo-data seed
│       ├── services/           # Availability, budget, weather, places, ICS, notifications
│       ├── utils/              # Shared helpers
│       ├── app.js              # Express application
│       └── server.js           # HTTP server bootstrap
├── docs/
│   ├── API.md                  # REST API reference
│   ├── TESTING.md              # Test plan and manual checklist
│   └── FEATURE-COVERAGE.md     # Requirement-to-implementation mapping
└── README.md
```

The original `Voyager_Assignment_2_Submission` folder and the Assignment 1 document are left untouched as source material.

---

## Prerequisites

- Node.js 18 or newer (developed on Node 24)
- npm 9 or newer
- MongoDB 6 or newer, running locally or an accessible MongoDB Atlas connection string

No paid API keys are required. All external integrations use free, open services and degrade gracefully to labelled demonstration data.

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

### 4. Seed the database

```bash
cd server
npm run seed
```

The seed is destructive for Voyager collections only. It recreates demo accounts, 4 destinations, 4 resorts, 12 bookable experiences, 3 guides, demonstration places, a complete traveller trip with bookings and itinerary items, reviews and one contact message.

### 5. Optional client configuration

The client uses a Vite proxy (`/api` → `http://localhost:5000`) in development, so no client environment file is required. If the API is hosted elsewhere, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

---

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Traveller | `traveler@voyager.example` | `Traveler123!` |
| Administrator | `admin@voyager.example` | `Admin123!` |

New accounts can also be created through the registration page. The admin role can only be granted through the database seed or the administrator dashboard; the client never elevates its own role.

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

## Feature tour

### Guest

- Browse every public page without an account.
- Filter destinations, resorts and experiences by search, price, rating and tags.
- View live/demo weather and map data.
- Use the contact form (stored in MongoDB and visible in the admin inbox).
- Use Explore Nearby with read-only fallbacks; saving and adding to a trip prompt for login.

### Traveller

1. Log in with the demo traveller account.
2. Open **My Trips** to see the seeded Pakistan Wellness Retreat or create a new trip.
3. Open the trip dashboard for the day-by-day timeline, weather, budget breakdown and calendar export.
4. Add a spa or activity from its detail page, choose a date and available slot, optionally attach it to a trip, and confirm.
5. Request a resort stay with check-in/check-out dates; room availability is checked again by the server.
6. Record an external booking (flight, train, tour) from **Bookings**.
7. Manage reminders in **Notifications**: mark read, dismiss, download the calendar file and review channel status.
8. Explore **Nearby**, filter by dietary needs and budget, save places and add them to the trip.
9. Edit profile, preferences and reminder channels in **Profile**; change the password there too.
10. Leave or edit reviews from resort/spa/activity/destination pages.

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
| OSRM public routing | Estimated route duration for departure advice | No departure-advice notification; the rest of the app continues normally |
| Open-Meteo | Current weather and daily forecast for trips and destinations | "Forecast unavailable" messaging; pages keep working |
| WhatsApp Business API | Optional reminder channel | Channel recorded as `skipped` with an explanation; in-app and calendar channels remain available |

Set `EXTERNAL_APIS_ENABLED=false` in `server/.env` to force demonstration fallbacks (useful for offline demos).

Email delivery is intentionally not configured. Email is recorded as an unavailable/skipped channel rather than pretending a message was sent.

### Traffic note

OSRM’s public router returns road-network travel times, not live congestion. Departure advice therefore uses route duration plus a weather-based buffer and is explicitly labelled as an estimate, not live traffic. This keeps the feature honest and functional without a paid traffic provider.

### WhatsApp integration path

To enable WhatsApp delivery, set `WHATSAPP_ENABLED=true` and provide `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` and an approved `WHATSAPP_TEMPLATE_NAME`. The notification service will queue the channel instead of marking it skipped. Sending the actual template message requires a Meta-approved template and business account; that outbound call is intentionally left to deployment configuration.

---

## Scripts

| Location | Command | Purpose |
| --- | --- | --- |
| `server` | `npm run dev` | Start the API with nodemon |
| `server` | `npm start` | Start the API with Node |
| `server` | `npm run seed` | Reset and reseed demo data |
| `server` | `npm run test:smoke` | Run the read-only API smoke test against a running, seeded API |
| `client` | `npm run dev` | Start the Vite dev server |
| `client` | `npm run build` | Production build into `client/dist` |
| `client` | `npm run preview` | Preview the production build |

The smoke test accepts `BASE_URL`, `SMOKE_TRAVELLER_EMAIL`, `SMOKE_TRAVELLER_PASSWORD`, `SMOKE_ADMIN_EMAIL` and `SMOKE_ADMIN_PASSWORD` environment variables.

---

## Documentation

- [`docs/API.md`](docs/API.md) — endpoint reference, authentication, payloads and errors
- [`docs/TESTING.md`](docs/TESTING.md) — automated smoke test plus a role-by-role manual checklist
- [`docs/FEATURE-COVERAGE.md`](docs/FEATURE-COVERAGE.md) — how Assignment 1 requirements and Assignment 2 design intent map to the implementation

---

## Known limitations

- **No online payments.** Bookings are requests recorded in the database.
- **No third-party booking sync.** External bookings are logged manually, matching the assignment assumption that Skyscanner/Bookkaro/TicketWala expose no sync API.
- **Email is not delivered.** The channel is recorded as skipped/unavailable.
- **WhatsApp requires approved Meta credentials.** Without them the channel is marked skipped and the app remains fully usable.
- **Live traffic is not available.** Departure advice uses routed distance plus weather buffers and says so in the message.
- **Demonstration place data replaces live places during outages.** Demonstration records are visibly labelled in the UI and API.
- Maps require network access for tiles; the rest of the itinerary still works without them.
