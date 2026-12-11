# Voyager — Testing Guide

This guide covers the automated API smoke test and a manual acceptance checklist for each role. Run everything against a freshly seeded database so the demo data matches the expected outcomes.

---

## 1. Preparation

```bash
# Terminal 1 — MongoDB must be running

# Terminal 2 — API
cd server
npm install
copy .env.example .env
npm run seed
npm run dev

# Terminal 3 — client
cd client
npm install
npm run dev
```

| Check | Expected |
| --- | --- |
| `http://localhost:5000/api/health` | `200` with `"success": true` |
| `http://localhost:5173` | Voyager home page loads with imagery and navigation |
| `npm run build` in `client` | Build completes without errors |

### Reset between test runs

```bash
cd server
npm run seed
```

This clears only Voyager collections and recreates the demo accounts, catalogue, trip, bookings, itinerary, reviews, places and contact message.

---

## 2. Automated API smoke test

The script is read-only apart from login timestamps. It does **not** create or delete records.

```bash
cd server
npm run test:smoke
```

Optional environment variables:

```bash
BASE_URL=http://localhost:5000
SMOKE_TRAVELLER_EMAIL=traveler@voyager.example
SMOKE_TRAVELLER_PASSWORD=Traveler123!
SMOKE_ADMIN_EMAIL=admin@voyager.example
SMOKE_ADMIN_PASSWORD=Admin123!
```

Expected output (all checks must pass):

```
15 passed, 0 failed.
```

Covered checks:

1. Health endpoint
2. Home content and public statistics
3. Destination list and detail
4. Resort, spa, activity and combined experience catalogues
5. Guides list and detail
6. Spa, activity and resort availability
7. Nearby places with live/demo source marker
8. Reviews and public weather
9. Protected routes reject anonymous requests
10. Traveller login and role
11. Traveller profile, trips, bookings, notifications and saved places
12. Trip weather and both ICS exports
13. Traveller blocked from admin endpoints (`403`)
14. Admin login and dashboard statistics
15. All ten admin management lists

If a check fails, the script prints the endpoint, status and a short body excerpt. Re-run the seed before debugging data-related failures.

---

## 3. Manual acceptance checklist

### 3.1 Guest and public pages

| # | Steps | Expected result |
| --- | --- | --- |
| G1 | Open `/` | Hero, marquee, destinations, resorts, experiences and editorial sections render; no console errors |
| G2 | Navigate Home → Discover → Destinations → Destinations detail | Cards and imagery match the prototype; destination detail shows related resorts/experiences |
| G3 | Open Resort & Spa, Resorts, a resort detail | Consistent layout; prices, amenities, availability and reviews visible |
| G4 | Open Spa & Wellness, Activities, an experience detail | Services list and detail pages render; "Check availability" opens the booking dialog |
| G5 | Open Guides and a guide detail | Editorial guide content renders |
| G6 | Open Explore Nearby | Map and cards render. If Overpass is unavailable, a clearly labelled demonstration notice appears |
| G7 | Apply Nearby filters (category, budget, diet, rating, open now) | Counts and cards update; no request errors |
| G8 | Open About, Contact, Privacy, Terms | Pages render; Contact form is usable |
| G9 | Submit the Contact form as a guest | Success message; record appears later in the admin inbox |
| G10 | Open a protected URL while logged out (`/trips`) | Redirect to `/login`; after login, return to the intended page |
| G11 | Open an unknown URL | Styled 404 page with working links |
| G12 | Resize to 390 px width | No horizontal overflow; navigation collapses to the mobile menu |

### 3.2 Registration and session

| # | Steps | Expected result |
| --- | --- | --- |
| A1 | Register with a new email and valid password | Account created, token stored, redirected into the app |
| A2 | Try registering with an existing email | Clear duplicate-email error |
| A3 | Try a short password or one without a number | Inline validation explains the requirement |
| A4 | Log out and log back in | Session restored; navbar shows the user menu |
| A5 | Refresh a protected page | Session persists from the stored JWT |
| A6 | Change password in Profile | Old password rejected afterwards; new password works |
| A7 | Save profile, preferences and reminder channels | Toast confirms; values persist after reload |

### 3.3 Trips, itinerary, budget and weather

| # | Steps | Expected result |
| --- | --- | --- |
| T1 | Open My Voyages as the demo traveller | Seeded "Pakistan Wellness Retreat" appears with dates and budget |
| T2 | Create a trip from Create Trip (destination, dates, budget, accommodation) | Trip appears in My Voyages and opens the Trip Planner |
| T3 | Open the Trip Planner | Day-by-day timeline, planned count, weather, budget and bookings render |
| T4 | Add an itinerary item | Item appears on the correct day; totals update |
| T5 | Edit an item's time, cost or status | Changes persist and are reflected in the timeline and budget |
| T6 | Cancel an item linked to a booking | Confirmation is requested; linked booking is cancelled; notification created |
| T7 | Remove a cancelled item | Item disappears; success toast |
| T8 | Try an invalid time or missing title | Validation prevents submission |
| T9 | Edit trip dates/budget/notes | Dashboard values update |
| T10 | Delete a test trip | Trip and its items disappear from the list |
| T11 | Download the trip `.ics` | File downloads and opens as a valid calendar |
| T12 | View trip weather | Current conditions or an explicit unavailable state; page never crashes |

### 3.4 Bookings and external bookings

| # | Steps | Expected result |
| --- | --- | --- |
| B1 | Open a spa detail and check availability for a future date | Slots display with remaining capacity; closed days explained |
| B2 | Book a slot without a trip | Booking succeeds; reference number shown in Bookings |
| B3 | Book a slot attached to a trip | Booking and itinerary item are created together |
| B4 | Book the same slot past capacity | Server rejects with a clear conflict message |
| B5 | Request a resort stay for valid dates | Pending booking with room/night breakdown and reference |
| B6 | Request more rooms than remain | Conflict message; no booking created |
| B7 | Cancel an eligible booking from Bookings | Status becomes cancelled; linked itinerary item is updated |
| B8 | Record an external booking (provider, dates, cost, reference, URL, trip) | Booking appears as confirmed and is attached to the trip |
| B9 | Filter Bookings by type and status | Lists filter correctly |
| B10 | Download the reminders `.ics` | Valid calendar file containing upcoming items |

### 3.5 Notifications

| # | Steps | Expected result |
| --- | --- | --- |
| N1 | Open Notifications | Cards show type, title, body, scheduled time and channel statuses |
| N2 | Mark one read | Unread styling/count updates |
| N3 | Dismiss one | Card is removed; count updates |
| N4 | Trigger a booking status change as admin, then refresh as traveller | Booking-update notification appears |
| N5 | Review channel records | In-app `sent`, calendar `pending`, email `skipped`; WhatsApp follows configuration |
| N6 | Review a departure reminder | Includes route estimate, weather buffer and a plain statement that it is not live traffic |

### 3.6 Reviews and ratings

| # | Steps | Expected result |
| --- | --- | --- |
| R1 | Submit a review on a resort, spa, activity or destination | Review appears; rating average/count update |
| R2 | Edit an own review | Updated text/rating appears; averages recalculate |
| R3 | Delete an own review | Removed from the public list; averages recalculate |
| R4 | Attempt a second review for the same target | The create form is replaced by an edit affordance; no duplicate is created |

### 3.7 Admin

| # | Steps | Expected result |
| --- | --- | --- |
| AD1 | Log in as admin and open `/admin` | Dashboard statistics and recent activity load |
| AD2 | Visit the dashboard as a traveller | "Administrator access only" panel; no admin data leaks |
| AD3 | Create, edit and delete a destination | Public destinations page reflects the change |
| AD4 | Repeat CRUD for resorts, spa services, activities, places and guides | Changes persist and appear publicly |
| AD5 | Change a booking status | Traveller receives a notification; booking list updates |
| AD6 | Change a user's role | Role persists; the affected user's next session reflects it |
| AD7 | Deactivate a user | Deactivated account cannot log in |
| AD8 | Change contact-message status and delete a test message | Inbox updates correctly |
| AD9 | Delete a review from the admin list | Review disappears; target rating recalculates |

### 3.8 Resilience and external fallbacks

| # | Steps | Expected result |
| --- | --- | --- |
| X1 | Set `EXTERNAL_APIS_ENABLED=false` and restart the API | Nearby, weather and routing use labelled demo/unavailable states |
| X2 | Disable the network or block Overpass | The app keeps working; demonstration notice is explicit |
| X3 | Stop MongoDB and reload | API returns a controlled error; the client shows an error panel rather than a blank screen |
| X4 | Use an expired/invalid token | Client clears the session and asks the user to log in |
| X5 | Submit invalid IDs to API endpoints | `400`/`404` with a readable message, never a stack trace |

---

## 4. What was verified during development

The following were exercised against the running app and seeded database:

- All public routes, auth flows, profile updates, password change, trip CRUD, itinerary CRUD, spa/activity/resort bookings, cancellation, external bookings, reviews, notifications, saved places, contact form, 404, and protected-route redirects.
- Admin statistics, all catalogue tabs, destination CRUD, booking status changes, user role changes, message status changes and review moderation.
- Visual verification at 1440 px and 390 px for Home, Destinations, Resort & Spa, About, Contact, Trip Dashboard, Bookings, Nearby, Admin, resort detail and mobile Home/Trip Dashboard.
- Client production build and the 15-check API smoke test.

---

## 5. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running | Start MongoDB or fix `MONGODB_URI` |
| Client shows network errors | API not running or wrong port | Start `server` on 5000; confirm the Vite proxy target |
| `401` on every page | Stale token in localStorage | Clear site data or log in again |
| Login fails after reseeding | Old credentials cached in the browser | Log out, clear the token, log in with the seeded credentials |
| Nearby places show demonstration labels | Overpass unavailable or rate-limited | Expected fallback; retry later or keep the labelled demo data |
| Calendar file is empty | No upcoming reminders | Create a booking or itinerary item, then call notification sync |
| Port already in use | Another dev server is running | Stop the old process or change `PORT` and the Vite proxy |
