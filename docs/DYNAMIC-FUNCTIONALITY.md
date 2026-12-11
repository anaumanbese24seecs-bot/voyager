# Dynamic Functionality — Data Flows

This document describes the actual server-side features, the SRS requirement each satisfies, and how data moves from the browser to Express and MongoDB and back. Endpoint paths and collection names are taken from the source code.

General flow:

```text
React page/component
  → axios instance (client/src/api/client.js, JWT in Authorization header)
  → Express route (server/src/routes/*.js)
  → auth / validation middleware
  → controller (server/src/controllers/*.js)
  → Mongoose model + optional service (server/src/services/*.js)
  → MongoDB collection
  → JSON response { success, message, data, meta }
  → React state update + toast
```

---

## 1. Authentication and profile — FR2

- **What it does:** Registers users, hashes passwords with bcrypt, issues JWTs, protects routes, and stores profile, travel preferences, alert channels and a profile-level budget.
- **Frontend:** `client/src/pages/Auth.jsx`, `client/src/pages/Profile.jsx`, `client/src/context/AuthContext.jsx`
- **API:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/me`, `PUT /api/auth/password`
- **Backend:** `authController.js`, `middleware/auth.js`, `User.js`
- **Collection:** `users`
- **Flow:** The form posts JSON → express-validator checks it → `register` normalises the email, rejects duplicates, calls `user.setPassword()` (bcrypt) and saves → a JWT is signed → the client stores it in `localStorage` and Axios attaches it to later requests. `PUT /me` merges preferences and validates `budgetPreference.min <= budgetPreference.max` before saving.
- **Screenshot:** `screenshots/profile-desktop.jpg`

---

## 2. Trip creation and dashboard — FR3

- **What it does:** Creates a trip with destination, dates, accommodation and budget, then returns the trip, its itinerary, bookings, budget summary and destination for the dashboard.
- **Frontend:** `client/src/pages/MyVoyages.jsx`, `client/src/pages/CreateTrip.jsx`, `client/src/pages/TripPlanner.jsx` (legacy `/trips` routes redirect to these)
- **API:** `GET/POST /api/trips`, `GET/PUT/DELETE /api/trips/:id`, `GET /api/trips/:id/weather`, `GET /api/trips/:id/calendar.ics`
- **Backend:** `tripController.js`, `budgetService.js`, `weatherService.js`, `icsService.js`
- **Collections:** `trips`, `itineraryitems`, `bookings`, `destinations`
- **Flow:** `POST /trips` validates the payload and saves a `Trip` owned by `req.user._id`. `GET /trips/:id` loads the trip, checks ownership (`trip.user === req.user._id`), then queries linked items/bookings and computes the budget with a MongoDB aggregation. The dashboard renders the day timeline, weather card, budget card and `.ics` export.
- **Screenshot:** `screenshots/trip-dashboard-desktop.jpg`

---

## 3. Itinerary editing and cancellation — FR12

- **What it does:** Adds, edits and cancels itinerary items, with confirmation in the UI.
- **Frontend:** `client/src/pages/TripDashboard.jsx`
- **API:** `POST /api/trips/:id/items`, `PUT /api/trips/:tripId/items/:itemId`, `DELETE /api/trips/:tripId/items/:itemId`
- **Backend:** `tripController.js` (`addItineraryItem`, `updateItineraryItem`, `deleteItineraryItem`)
- **Collection:** `itineraryitems`
- **Flow:** The modal posts the item; the controller confirms the trip belongs to the user and saves an `ItineraryItem`. Edits use `findOneAndUpdate` scoped to the trip and user. Deletion sets `status: 'cancelled'` (or removes a cancelled item) and, if a booking is linked, cancels the booking too. The client refetches and shows a toast.
- **Screenshot:** `screenshots/trip-dashboard-desktop.jpg`

---

## 4. Booking and itinerary integration — FR4 / FR5

- **What it does:** Creates spa/activity/resort/external bookings, checks slot or room availability, and mirrors each booking into exactly one itinerary item. Cancellation and admin status updates stay in sync.
- **Frontend:** `BookingDialog.jsx`, `ResortBookingDialog.jsx`, `Bookings.jsx`, `TripDashboard.jsx`
- **API:** `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/cancel`
- **Backend:** `bookingController.js`, `availabilityService.js`, `attachItineraryItem()`
- **Collections:** `bookings`, `itineraryitems`, `spaservices`, `activities`, `resorts`
- **Flow:**
  1. Browser posts `{ type, serviceId, tripId, date, startTime, guests }`.
  2. The controller loads the service, validates it is active, and calls `assertSlotAvailable()` or `getResortAvailability()`.
  3. It calculates the cost, creates a `Booking` with a reference number and `status: 'pending'` (external bookings are confirmed immediately).
  4. `attachItineraryItem()` looks for an existing item linked to the booking; if none, it creates one with the same date/time/cost and sets `booking.itineraryItem`.
  5. `notifyBookingStatus()` creates a `booking_update` notification.
  6. On cancellation or admin status change, the linked itinerary item's status is updated to match.
- **Screenshot:** `screenshots/bookings-desktop.jpg`

---

## 5. Budget tracking — FR7

- **What it does:** Aggregates itinerary spending per category and compares it with the trip budget.
- **Frontend:** `TripDashboard.jsx` budget card; trip list shows budget.
- **API:** `GET /api/trips/:id` (includes `budget`)
- **Backend:** `budgetService.js` (`getBudgetSummary`)
- **Collection:** `itineraryitems`
- **Flow:** MongoDB aggregation matches `{ trip, status: { $ne: 'cancelled' } }`, groups by `expenseCategory` and sums `estimatedCost`. The controller returns `spent`, `remaining`, `percentUsed`, `overBudget` and `byCategory`; the UI renders the progress bar and breakdown.

---

## 6. Nearby discovery and saved places — FR6

- **What it does:** Finds restaurants, cafés, attractions, parks and walks around a destination, filters them, displays a map and saves places to the user's journal.
- **Frontend:** `ExploreNearby.jsx`, `PlaceMap.jsx`
- **API:** `GET /api/places/nearby`, `GET /api/places/saved`, `POST /api/places/:id/save`, `DELETE /api/places/:id/save`
- **Backend:** `placeController.js`, `placesService.js`
- **Collections:** `places`, `users.savedPlaces`
- **Flow:** The page sends destination coordinates plus filters. The controller queries the `places` collection and may call Overpass/Nominatim; failed live calls fall back to `isDemo: true` records that the UI labels. Saving pushes the place id into `user.savedPlaces`; unsaving pulls it.

---

## 7. Reviews and eligibility — FR10

- **What it does:** Lets users review resorts, spa services, activities, destinations, places and completed trips. Eligibility is enforced on the server.
- **Frontend:** `ReviewSection.jsx`, `TripDashboard.jsx`
- **API:** `GET /api/reviews`, `GET /api/reviews/eligibility`, `GET /api/reviews/mine`, `POST /api/reviews`, `PUT /api/reviews/:id`, `DELETE /api/reviews/:id`
- **Backend:** `reviewController.js`, `ratingService.js`
- **Collections:** `reviews`, plus the target collection (`resorts`, `spaservices`, `activities`, `destinations`, `places`, `trips`)
- **Flow:**
  1. The component loads reviews and calls `GET /reviews/eligibility?targetType=…&targetId=…`.
  2. `getEligibility()` returns `allowed` and a reason:
     - `Trip`: the trip must belong to the user and have `status === 'completed'` or `endDate < now`.
     - `Resort`, `SpaService`, `Activity`: a booking for that exact service must be `completed` or have a past date/end date.
     - `Destination`, `Place`: open to authenticated users.
  3. On submit, the controller repeats the eligibility check, rejects duplicates (unique index), saves the review, and calls `recalculateTargetRating()` to update the target's `ratingAverage`/`ratingCount`.
  4. The UI shows the reason instead of the form when the user is not eligible.
- **Screenshot:** `screenshots/trip-completed-desktop.jpg`, `screenshots/resort-detail-desktop.jpg`

---

## 8. Multi-channel reminders and browser push — FR8

- **What it does:** Generates in-app, calendar, browser-push and optional WhatsApp reminders; tracks per-channel delivery; retries failures; prevents duplicates.
- **Frontend:** `Notifications.jsx`, `Profile.jsx`, `client/public/sw.js`
- **API:** `GET /api/notifications`, `POST /api/notifications/sync`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications/:id`, `GET /api/notifications/calendar.ics`, `GET /api/notifications/capabilities`, `GET /api/notifications/push/public-key`, `POST /api/notifications/push/subscribe`, `DELETE /api/notifications/push/subscribe`, `POST /api/notifications/push/test`, `POST /api/notifications/deliver-due`
- **Backend:** `notificationController.js`, `notificationService.js`, `notificationScheduler.js`, `pushService.js`, `whatsappService.js`, `icsService.js`
- **Collections:** `notifications`, `pushsubscriptions`, `users`
- **Flow:**
  1. When the app loads or the notifications page opens, the client calls `POST /notifications/sync`.
  2. `syncUserNotifications()` reads the user's bookings and itinerary within a 30-day horizon, builds reminder records with deterministic `dedupeKey` values, and upserts them. Existing keys are not duplicated.
  3. `buildChannels()` creates one entry per selected channel with an honest initial status: in-app `sent`, calendar `ready`, push `pending` only when VAPID exists, WhatsApp `pending` only when configured, email `skipped`.
  4. The background scheduler calls `processDueNotifications()` every minute. It sends browser pushes via `web-push` to every `PushSubscription` for the user and WhatsApp templates via the Meta Graph API when configured.
  5. Results update `status`, `attempts`, `sentAt`, `lastAttemptAt` and `detail`. Failures retry up to three times, then become `failed`. Expired push endpoints are deleted.
  6. The notification centre displays the channel chips (e.g. `browserPush sent`, `whatsapp skipped`) with a tooltip explaining the provider result.
  7. Browser push: the page requests permission, registers `/sw.js`, subscribes with the VAPID public key, and posts the subscription to the server. The service worker displays the notification and focuses/opens the relevant URL on click.
- **Screenshots:** `screenshots/notifications-desktop.jpg`

---

## 9. Traffic- and weather-aware departure estimates — FR9

- **What it does:** Recalculates when the traveller should leave, compares it with the previous estimate, and creates a `departure_change` notification when it moves by at least five minutes.
- **Frontend:** `TripDashboard.jsx` (adds coordinates to items), `Notifications.jsx` (shows the alert)
- **API:** triggered by `POST /api/notifications/sync`; delivered by the scheduler; `GET /api/notifications/capabilities` exposes whether live traffic is configured
- **Backend:** `notificationService.js` (`departureAdvice`, `recordDepartureChange`), `trafficService.js`, `weatherService.js`
- **Collections:** `departureestimates`, `notifications`
- **Flow:**
  1. For time-sensitive items in the next seven days, the service reads the accommodation coordinates and the item coordinates.
  2. `getTrafficAwareRoute()` calls TomTom with `traffic=true` when `TOMTOM_API_KEY` is set; otherwise it calls OSRM and labels the result `osrm-route-estimate`, `liveTraffic: false`.
  3. `getForecastForDate()` adds a weather buffer: 20 minutes at ≥60% precipitation probability, 10 minutes at ≥30%, otherwise 5.
  4. `leaveAt = item start − (routeMinutes + buffer)`.
  5. `recordDepartureChange()` stores the first estimate in `departureestimates`. On later syncs it compares the new `leaveAt` with the stored value; a difference of ≥5 minutes creates a `departure_change` notification containing the old and new times, provider label and forecast.
  6. The message never calls an OSRM estimate “live traffic”.
- **Verified example:** shifting a stored estimate by 30 minutes produced: “Your advised departure moved 30 minutes later: from 09:02 UTC to 09:32 UTC. Route estimate is about 8 minutes (OSRM; live traffic is not configured).”

---

## 10. Admin content management — FR11

- **What it does:** Admin-only statistics and CRUD for destinations, resorts, spa services, activities, places and guides; booking status updates; user role management; review moderation; contact inbox.
- **Frontend:** `client/src/pages/Admin.jsx`, `client/src/components/AdminResource.jsx`
- **API:** `/api/admin/*` (see `server/src/routes/adminRoutes.js`)
- **Backend:** admin controllers, `middleware/auth.js` (`adminOnly`)
- **Collections:** all catalogue collections, `bookings`, `users`, `reviews`, `contactmessages`
- **Flow:** `router.use(protect, adminOnly)` rejects non-admins with 403 before any handler runs. The React admin page calls the relevant resource endpoint, and the controller validates and writes through Mongoose. Status changes on bookings also update the linked itinerary item and create a notification for the traveller.
- **Screenshot:** `screenshots/admin-desktop.jpg`

---

## 11. Contact messages — FR1 / database form

- **What it does:** Stores contact submissions in MongoDB and exposes them to admins.
- **Frontend:** `client/src/pages/Contact.jsx`
- **API:** `POST /api/contact`, `GET /api/admin/contact-messages`, `PATCH /api/admin/contact-messages/:id`, `DELETE /api/admin/contact-messages/:id`
- **Backend:** `contactController.js`
- **Collection:** `contactmessages`
- **Flow:** The public form posts name, email, phone, subject and message; express-validator checks them; the controller saves a `ContactMessage` and returns its id. Admins read/update/delete from the admin inbox.

---

## 12. Search, filtering and sorting

- **What it does:** Database-driven search and filters across destinations, resorts, experiences and places.
- **Frontend:** `Destinations.jsx`, `Resorts.jsx`, `Spa.jsx`, `Activities.jsx`, `Guides.jsx`, `ExploreNearby.jsx`
- **API:** `GET /api/destinations`, `/api/resorts`, `/api/experiences`, `/api/spa-services`, `/api/activities`, `/api/places/nearby`
- **Backend:** content/place controllers
- **Collections:** `destinations`, `resorts`, `spaservices`, `activities`, `places`, `guides`
- **Flow:** Query parameters (`q`, `destination`, `minPrice`, `maxPrice`, `rating`, `tags`, `category`, `sort`) build a MongoDB filter and sort object. The response includes `meta` pagination. No filtering is done only in the browser.

---

## Screenshot index

All screenshots are actual captures of the running application at `http://localhost:5173` (desktop 1440×900, mobile 390×844, tablet 768×1024). See `docs/submission/screenshots/`.
