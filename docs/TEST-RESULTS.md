# Test Results

All results below were produced by running the application locally on the date shown. Nothing in this document is projected or estimated.

- **Date of final run:** 11 December 2026
- **Platform:** Windows 11, Node.js 24.13.0, MongoDB 8.2.4
- **API:** `http://localhost:5000` (Express 4, Mongoose 8)
- **Client:** `http://localhost:5173` (Vite 6.4.6, React 18)
- **Database:** `mongodb://127.0.0.1:27017/voyager` (freshly seeded)
- **Browser:** Google Chrome (headless), 1440×900, 390×844 and 768×1024

## 1. Summary

| Suite | Tests | Passed | Failed | Status |
| --- | ---: | ---: | ---: | --- |
| API acceptance test (`server/scripts/acceptance-test.mjs`) | 32 | 32 | 0 | **Pass** |
| API smoke test (`server/scripts/smoke-test.mjs`) | 15 | 15 | 0 | **Pass** |
| Client production build (`vite build`) | 1 | 1 | 0 | **Pass** (bundle-size warning only) |
| Browser capture / console errors (62 UI captures + 2 GitHub captures) | 64 | 64 | 0 | **Pass** (0 console errors) |

> The acceptance suite initially reported 29/32. The three failures (T12, T16, T17) were traced to the test predicates comparing the whole result object with a numeric HTTP status. The API responses were already correct (`status: 200`, `hasItems: true`, `linked: true`, `itemStatus: "cancelled"`). The predicates were corrected and the suite re-ran at 32/32. No application code was changed to make these tests pass.

> **Final re-verification (11 December 2026, after merging all four feature branches):** acceptance **32/32**, smoke **15/15**, production build passed, and 31 route/viewport checks (desktop, mobile and admin) returned HTTP 200 with 0 console errors and no horizontal overflow.

## 2. Acceptance test — 32/32

Command:

```bash
cd server
node scripts/acceptance-test.mjs
```

Final output:

```text
PASS | T01 | Reliability
PASS | T02 | FR2 Registration
PASS | T03 | FR2 Login
PASS | T04 | FR2 Profile read
PASS | T05 | FR2 Profile budget persistence
PASS | T06 | FR2 Budget validation
PASS | T07 | FR1 Public discovery
PASS | T08 | FR6 Search/filter
PASS | T09 | FR1 Resort listing
PASS | T10 | FR1 Experience listing
PASS | T11 | FR3 Create trip
PASS | T12 | FR3 Trip dashboard data
PASS | T13 | FR3 Add itinerary item
PASS | T14 | FR12 Update itinerary item
PASS | T15 | FR12 Cancel itinerary item
PASS | T16 | FR4 Booking creates itinerary item
PASS | T17 | FR4 Cancel booking syncs itinerary
PASS | T18 | FR10 Review gating without completed booking
PASS | T19 | FR10 Review open target
PASS | T20 | FR10 Duplicate review prevented
PASS | T21 | FR2 Unauthenticated trip access blocked
PASS | T22 | Security Cross-user trip access blocked
PASS | T23 | FR10 Completed trip eligibility
PASS | T24 | FR8 Notification sync
PASS | T25 | FR8 Reminder capabilities
PASS | T26 | FR8 Push public key
PASS | T27 | FR8 Push failure is reported
PASS | T28 | FR11 Admin statistics
PASS | T29 | Security Admin-only route blocked
PASS | T30 | FR11 Admin booking list
PASS | T31 | Contact form persistence
PASS | T32 | Admin contact inbox

32/32 passed, 0 failed.
```

### What each test proves

| ID | Assertion | Actual result |
| --- | --- | --- |
| T01 | Health endpoint returns 200 with `success: true` | 200 |
| T02 | Registration returns 201 and a JWT | 201 |
| T03 | Login returns 200 | 200 |
| T04 | Authenticated profile read returns 200 | 200 |
| T05 | `budgetPreference.max` persists as 175000 | 175000 |
| T06 | `min > max` is rejected | 422 |
| T07 | Destination listing returns rows | rows returned |
| T08 | Destination search `q=hunza` returns rows | rows returned |
| T09 | Resort listing returns rows | rows returned |
| T10 | Experience listing returns rows | rows returned |
| T11 | Trip creation returns 201 | 201 |
| T12 | Trip detail returns 200 with an `items` array | 200, `items` array |
| T13 | Itinerary item creation returns 201 | 201 |
| T14 | Itinerary item update returns 200 | 200 |
| T15 | Itinerary item cancellation returns 200 | 200 |
| T16 | Booking returns 201 and is linked to an itinerary item | 201, linked |
| T17 | Cancelling the booking cancels the linked item | 200, `cancelled` |
| T18 | Review without a completed booking is rejected | 403 |
| T19 | Open destination review is accepted | 201 |
| T20 | Duplicate review is rejected | 409 |
| T21 | Anonymous trip access is rejected | 401 |
| T22 | Cross-user trip access is rejected | 404 |
| T23 | Completed trip review eligibility is `allowed` | `allowed: true` |
| T24 | Notification sync creates reminders | 18 reminders (final run; assertion is `> 0`) |
| T25 | Capabilities report in-app and calendar support | both `true` |
| T26 | VAPID public key is served | key returned |
| T27 | Push test without a subscription reports failure | 409 |
| T28 | Admin statistics load | 200 |
| T29 | Non-admin admin access is rejected | 403 |
| T30 | Admin booking list loads | 200 |
| T31 | Contact form persists | 201 |
| T32 | The new contact message appears in the admin inbox | found |

The test creates a temporary user, trip, item, booking, review and contact message and deletes them afterwards. The database was re-seeded after the suite.

## 3. Smoke test — 15/15

Command:

```bash
cd server
npm run test:smoke
```

Result:

```text
15 passed, 0 failed.
```

Covered: health, public stats, destination/resort/spa/activity/guide catalogues, availability, nearby fallback, public reviews/weather, anonymous protection, traveller login, traveller profile/trips/bookings/notifications, weather and calendar exports, admin authorization, admin login, admin lists.

## 4. Client production build

Command:

```bash
cd client
npm run build
```

Result:

```text
vite v6.4.6 building for production...
✓ 192 modules transformed.
dist/index.html                    1.08 kB │ gzip:  0.57 kB
dist/assets/index-DnbCeO7K.css   162.92 kB │ gzip: 31.97 kB
dist/assets/index-BVkWyV_Q.js    645.41 kB │ gzip: 190.33 kB
✓ built in 4.22s
```

One warning: the JavaScript bundle exceeds Vite's 500 kB advisory limit. This is a performance note, not a build failure. Code-splitting is listed as future work.

## 5. Browser and responsive verification

- 62 UI captures plus 2 GitHub evidence captures are stored in `docs/submission/screenshots/`.
- Desktop (1440×900): 29 pages, including the 404.
- Mobile (390×844): the same 29 pages.
- Tablet (768×1024): Home, Destinations, Trip Planner and Notifications.
- `console-issues.json` contains `[]` — no browser console errors or uncaught exceptions during the capture run. Images are scrolled into view before capture so the lazy-loaded photographs appear in the report.
- Navigation, forms, the Atlas destination filters, the redesigned My Voyages/Trip Planner, review gating, notifications and admin view were exercised visually in those captures.
- Automated accessibility testing (axe/Lighthouse) was **not** run. Manual checks covered the skip link, visible focus, labelled inputs, landmarks and contrast. This is recorded as a limitation.

## 6. Manual feature verification

### FR2 — profile budget

- `PUT /api/auth/me` with `{ min: 50000, max: 175000 }` persisted and was returned by `GET /api/auth/me`.
- `{ min: 200000, max: 100000 }` returned 422 with a validation message.
- New trips pre-fill the budget field from `budgetPreference.max`.

### FR4 — booking and itinerary integrity

- Creating an external booking produced one linked itinerary item (`booking.itineraryItem`).
- Cancelling the booking changed the linked item's status to `cancelled`.
- Repeating the attachment step did not create a second item (idempotent lookup by booking id).

### FR8 — reminders and push

- `POST /api/notifications/sync` returned 18 reminders on the final run (an earlier seeded run reported 21). The acceptance assertion is `> 0`; the unique `dedupeKey` keeps repeated syncs idempotent.
- Capabilities endpoint reported `inApp: true`, `calendar: true`; push reported configured because local VAPID keys exist; WhatsApp reported not configured (no Meta credentials).
- `GET /api/notifications/push/public-key` returned the configured public key.
- `POST /api/notifications/push/test` returned **409** when no subscription existed and explained that no device was registered. It did not report a false success.
- The background scheduler started with the API: `Reminder scheduler started (every 60s).`

### FR9 — traffic/weather departure recalculation

Live traffic was **not** tested because no TomTom key is configured. The OSRM fallback was verified and is labelled as a route estimate.

Procedure:

1. Synced notifications for the seeded upcoming trip to create a `DepartureEstimate`.
2. Shifted the stored `leaveAt` back by 30 minutes.
3. Synced again.
4. Read notifications.

Actual notification produced:

```text
Departure time changed for Guided Nature Walk
Your advised departure moved 30 minutes later: from 09:02 UTC to 09:32 UTC.
Route estimate is about 8 minutes (OSRM; live traffic is not configured).
Forecast: Snow showers (65% precipitation probability).
```

This confirms previous/current comparison, the five-minute threshold, the `departure_change` type, the honest provider label and the weather buffer input.

### FR10 — review eligibility

| Case | Result |
| --- | --- |
| Activity without a booking | 403 |
| Upcoming trip owned by the user | 403 (`allowed: false`) |
| Completed trip owned by the user | 200 (`allowed: true`) |
| Activity with a completed booking | Review accepted |
| Duplicate review for the same target | 409 |

The UI fetches `GET /api/reviews/eligibility` and replaces the form with the reason when the user is not eligible. The server repeats the check on submit.

## 7. Dependency and merged-build verification

After merging `ui-redesign`, the client moved to Vite 6.4.6. The dependency install and build were rerun on the merged tree:

```text
client: npm install   → added 3 packages, changed 3 packages, audited 98 packages
client: npm run build → ✓ 192 modules transformed, built in 4.22s
server: npm run seed  → Voyager seed complete (15 collections)
server: tests         → 32/32 acceptance, 15/15 smoke
```

The previous clean-install check of the package-lock/seed flow was repeated by the merged seed and build above. The final submission ZIP is extracted and checked again during assembly.

Two moderate/high npm audit advisories remain in the client dependency tree; they are recorded as a maintenance note, not hidden.

## 8. Not executed / credential-gated

| Feature | Why it was not executed | What was verified instead |
| --- | --- | --- |
| TomTom live-traffic routing | No `TOMTOM_API_KEY` available | OSRM fallback, explicit `liveTraffic: false` label, change detection |
| WhatsApp template delivery | No Meta Business account, phone-number id or approved template | Capability reports `configured: false`; channel is stored as `skipped`, never `sent` |
| Email reminder delivery | No SMTP provider configured | Channel is stored as `skipped` with an explanatory detail |
| End-to-end browser push on a physical device | Headless capture does not grant real push permission | VAPID key endpoint, subscription API, service worker registration and honest 409 on missing subscription |
| Automated Lighthouse/axe audit | Not run in this environment | Manual accessibility checks only |

These limitations are also listed in `docs/ASSIGNMENT-3-COMPLIANCE.md` and the report's Future Work section.
