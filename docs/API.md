# Voyager REST API

Base URL in development: `http://localhost:5000/api`

The React client calls the API through the Vite proxy at `/api`, so browser code uses relative URLs.

---

## Conventions

### Response envelope

Successful responses:

```json
{
  "success": true,
  "message": "Human-readable message.",
  "data": {},
  "meta": { "page": 1, "limit": 12, "total": 24, "pages": 2 }
}
```

`meta` is only present on paginated collections. Some list endpoints add `meta.source` to identify live versus demonstration place data.

Errors:

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": [
    { "field": "email", "message": "Enter a valid email address." }
  ]
}
```

| Status | Meaning |
| --- | --- |
| `200` | Success |
| `201` | Resource created |
| `400` | Malformed identifier or request |
| `401` | Missing, invalid or expired token |
| `403` | Authenticated but not permitted (for example, non-admin on `/admin`) |
| `404` | Resource not found |
| `409` | Conflict (slot full, room unavailable, duplicate record) |
| `422` | Validation failure |
| `429` | Rate limit exceeded |
| `500` | Unexpected server error |

### Authentication

Send the JWT from login/registration as a bearer token:

```http
Authorization: Bearer <token>
```

Tokens are signed with `JWT_SECRET` and expire after `JWT_EXPIRES_IN` (default `7d`). Passwords are hashed with bcryptjs and never returned by the API.

### Pagination

Paginated endpoints accept:

| Query | Default | Notes |
| --- | --- | --- |
| `page` | `1` | 1-based |
| `limit` | `12` | Maximum `100` |

### Access levels

- **Public** — no token required
- **User** — valid JWT required
- **Admin** — valid JWT whose user has `role: "admin"`

---

## Authentication — `/auth`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Create an account and receive a token |
| `POST` | `/auth/login` | Public | Authenticate and receive a token |
| `GET` | `/auth/me` | User | Load the current profile |
| `PUT` | `/auth/me` | User | Update name, phone, WhatsApp number, bio, avatar, travel preferences and notification preferences |
| `PUT` | `/auth/password` | User | Change password; returns a new token and signs out other devices |
| `POST` | `/auth/verify-email` | Public | Confirm an address with `{ token }` from the email |
| `POST` | `/auth/resend-verification` | Public | Request a new link with `{ email }`; same reply for any address |
| `POST` | `/auth/forgot-password` | Public | Request a reset link with `{ email }`; same reply for any address |
| `POST` | `/auth/reset-password` | Public | Set a password with `{ token, password }`; ends every session |
| `POST` | `/auth/logout` | User | Stateless logout acknowledgement |

Auth endpoints are rate-limited to 30 attempts per 15 minutes per IP; those that send email to 10. Links work once: verification for 24 hours, reset for 30 minutes. With `REQUIRE_EMAIL_VERIFICATION=true`, booking returns `403` until the address is confirmed.

### Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Ayesha Khan",
  "email": "ayesha@example.com",
  "password": "Journey2026",
  "phone": "+92 300 0000000"
}
```

Password requirements: 10 to 72 characters with upper case, lower case and a number. Older passwords still work.

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "traveler@voyager.example",
  "password": "Traveler123!"
}
```

Response data:

```json
{
  "token": "<jwt>",
  "user": { "_id": "...", "name": "Sara Ahmed", "email": "...", "role": "user" }
}
```

### Update profile

`PUT /auth/me` accepts any of:

```json
{
  "name": "Sara Ahmed",
  "phone": "+92 300 1234567",
  "whatsappNumber": "+92 300 1234567",
  "bio": "Slow mornings and mountain air.",
  "travelPreferences": {
    "interests": ["Spa", "Hiking"],
    "dietary": ["Halal", "Vegetarian"],
    "travelStyle": "slow",
    "wellnessGoals": ["Relaxation"],
    "alertChannels": { "inApp": true, "calendar": true, "email": false, "whatsapp": true }
  },
  "notificationPreferences": {
    "bookingReminders": true,
    "itineraryReminders": true,
    "departureReminders": true,
    "marketing": false
  }
}
```

### Change password

```http
PUT /api/auth/password
Authorization: Bearer <token>

{ "currentPassword": "Traveler123!", "newPassword": "NewPass4567" }
```

---

## Public content

All routes in this section are public unless stated otherwise.

### Home and statistics

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/home` | Curated destinations, resorts, experiences, guides and journal content for the home page |
| `GET` | `/stats` | Public counts: destinations, resorts, experiences, travellers, reviews |

### Destinations — `/destinations`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/destinations` | Paginated destination list |
| `GET` | `/destinations/:idOrSlug` | Destination detail with related resorts and experiences |

Filters: `q`, `featured`, `sort`, `page`, `limit`.

### Resorts — `/resorts`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/resorts` | Paginated resort list |
| `GET` | `/resorts/:idOrSlug` | Resort detail with spa services, activities and reviews |
| `GET` | `/resorts/:id/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD` | Room availability and remaining rooms |

Filters: `q`, `destination`, `minPrice`, `maxPrice`, `rating`, `amenity`, `sort`, `page`, `limit`.

Availability response data includes `checkIn`, `checkOut`, `roomsAvailable`, `roomsLeft`, `available`.

### Experiences — `/experiences`, `/spa-services`, `/activities`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/experiences` | Combined spa and activity catalogue |
| `GET` | `/spa-services` | Spa service list |
| `GET` | `/spa-services/:idOrSlug` | Spa detail |
| `GET` | `/spa-services/:id/availability?date=YYYY-MM-DD` | Slots, capacity and blackout state |
| `GET` | `/activities` | Activity list |
| `GET` | `/activities/:idOrSlug` | Activity detail |
| `GET` | `/activities/:id/availability?date=YYYY-MM-DD` | Slots, capacity and blackout state |

Filters: `q`, `destination`, `type`, `category`, `minPrice`, `maxPrice`, `rating`, `tag`, `sort`, `page`, `limit`.

Availability response data includes `date`, `day`, `dayAllowed`, `blackout`, `capacityPerSlot` and `slots` (each with `startTime`, `endTime`, `remaining`).

### Guides — `/guides`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/guides` | Guide list |
| `GET` | `/guides/:idOrSlug` | Guide detail |

### Reviews — `/reviews`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/reviews` | Public | Visible reviews; filter by `targetType`, `targetId`, `rating` |
| `GET` | `/reviews/mine` | User | Reviews written by the current user |
| `POST` | `/reviews` | User | Create a review |
| `PUT` | `/reviews/:id` | User | Edit an own review |
| `DELETE` | `/reviews/:id` | User | Delete an own review |

Create payload:

```json
{
  "targetType": "Resort",
  "targetId": "6890f...",
  "rating": 5,
  "title": "Quiet and restorative",
  "body": "The garden spa was the highlight of the week.",
  "visitDate": "2026-11-10"
}
```

Allowed `targetType` values: `Resort`, `SpaService`, `Activity`, `Destination`, `Place`, `Trip`. One review per user per target; the client replaces the create form with an edit affordance once a review exists. Rating averages on the target recalculate after create, update and delete.

### Weather

```http
GET /api/weather?lat=36.3167&lng=74.65
```

Returns current conditions, daily forecast and a live/unavailable source marker.

### Contact

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/contact` | Public | Store a contact message |

```json
{
  "name": "Demo Visitor",
  "email": "visitor@example.com",
  "phone": "+92 300 0000000",
  "subject": "Question about the retreat",
  "message": "Is the walking programme suitable for beginners?"
}
```

---

## Places and map discovery

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/places` | Public | Stored/catalogue places with filters |
| `GET` | `/places/nearby` | Public | Nearby places from OpenStreetMap or demonstration fallback |
| `GET` | `/places/:id` | Public | Place detail |
| `GET` | `/places/saved` | User | The current user's saved places |
| `POST` | `/places/save` | User | Save a place by body `{ "placeId": "..." }` or place payload |
| `POST` | `/places/:id/save` | User | Save a place by id |
| `DELETE` | `/places/:id/save` | User | Remove a saved place |

Nearby query parameters:

| Parameter | Notes |
| --- | --- |
| `destination` | Destination slug or id used for coordinates |
| `lat`, `lng` | Explicit coordinates (override destination) |
| `radiusKm` | Search radius; default 5 |
| `categories` | Comma-separated category filter |
| `dietary` | Comma-separated dietary filter |
| `maxCost` | Maximum average cost |
| `minRating` | Minimum rating |
| `openNow` | `true`/`false` |
| `live` | `false` forces demonstration records |
| `includeDemo` | Include demonstration records alongside live data |

Response `meta.source` is `openstreetmap` or `demo`. Demonstration records carry an explicit `isDemo`/source marker and are labelled in the UI.

---

## Trips and itinerary

Every trip route requires a valid user token. Users can only read or modify their own trips.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/trips` | List trips with budget summary, item count and day count |
| `POST` | `/trips` | Create a trip |
| `GET` | `/trips/:id` | Trip detail with destination, itinerary items, bookings and budget |
| `PUT` | `/trips/:id` | Update trip fields |
| `DELETE` | `/trips/:id` | Delete a trip and its itinerary items |
| `GET` | `/trips/:id/weather` | Weather for the trip destination and dates |
| `GET` | `/trips/:id/calendar.ics` | Download the trip as an iCalendar file |
| `POST` | `/trips/:id/items` | Add an itinerary item |
| `PUT` | `/trips/:id/items/:itemId` | Edit an itinerary item |
| `DELETE` | `/trips/:id/items/:itemId` | Cancel/remove an itinerary item |

### Create trip

```json
{
  "title": "Autumn in Hunza",
  "destination": "6890f...",
  "startDate": "2026-11-20",
  "endDate": "2026-11-24",
  "totalBudget": 120000,
  "accommodation": {
    "name": "Hunza Serenity Lodge",
    "address": "Karimabad, Hunza",
    "coordinates": { "lat": 36.3167, "lng": 74.65 }
  },
  "notes": "Slow mornings, one hike, no rush."
}
```

### Add itinerary item

```json
{
  "title": "Sunrise yoga",
  "date": "2026-11-21",
  "startTime": "07:00",
  "endTime": "07:45",
  "type": "spa",
  "location": { "name": "Garden Terrace" },
  "estimatedCost": 2200,
  "expenseCategory": "wellness",
  "status": "planned",
  "notes": "Bring a light layer."
}
```

Item types include `spa`, `activity`, `resort`, `dining`, `transport`, `external` and `other`. Cancelling an item linked to a booking also cancels that booking.

---

## Bookings

All booking routes require a valid user token.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/bookings` | Current user's bookings; optional `type`, `status`, `trip` filters |
| `GET` | `/bookings/:id` | Booking detail |
| `POST` | `/bookings` | Create a booking request |
| `PATCH` | `/bookings/:id/cancel` | Cancel an eligible booking |
| `GET` | `/bookings/external-providers` | Suggested external providers |

### Spa or activity booking

```json
{
  "type": "spa",
  "serviceId": "6890f...",
  "date": "2026-11-21",
  "startTime": "09:00",
  "guests": 1,
  "tripId": "6890f...",
  "notes": "Prefer a quiet room."
}
```

The API verifies the slot against capacity and existing bookings, calculates the total from the service price and duration, creates a pending booking and attaches a linked itinerary item when a trip is supplied.

### Resort stay request

```json
{
  "type": "resort",
  "serviceId": "6890f...",
  "date": "2026-11-23",
  "endDate": "2026-11-25",
  "rooms": 1,
  "guests": 1,
  "tripId": "6890f...",
  "notes": "Late arrival."
}
```

Room availability is recalculated server-side; `409` is returned when rooms are unavailable.

### External booking record

```json
{
  "type": "external",
  "provider": "Skyscanner",
  "serviceName": "Return flight — Islamabad to Gilgit",
  "date": "2026-11-20",
  "startTime": "06:00",
  "endTime": "08:00",
  "guests": 1,
  "totalCost": 32000,
  "referenceNumber": "SKY-12345",
  "externalUrl": "https://www.skyscanner.net/",
  "tripId": "6890f...",
  "notes": "Manually recorded."
}
```

External bookings are recorded as `confirmed`; no third-party call is made or implied.

---

## Notifications and calendars

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/notifications` | List notifications; `unread=true`, `limit`, `page` |
| `GET` | `/notifications/unread-count` | Unread badge count |
| `POST` | `/notifications/sync` | Regenerate reminders from current bookings and itinerary items |
| `PATCH` | `/notifications/:id/read` | Mark one notification read |
| `PATCH` | `/notifications/read-all` | Mark all read |
| `DELETE` | `/notifications/:id` | Dismiss a notification |
| `GET` | `/notifications/calendar.ics` | Download all reminders as iCalendar |

Notifications contain channel records:

```json
{
  "channel": "calendar",
  "status": "pending",
  "detail": "Download the Voyager .ics calendar file…"
}
```

Channel status is `pending`, `sent`, `skipped` or `failed`. Email and WhatsApp are `skipped` when not configured, and `sent` only after the provider accepts the message.

`POST /internal/reminders/run` (header `X-Cron-Secret`) is called by the hourly schedule and answers `404` without the right secret.

Departure reminders combine OSRM route duration with an Open-Meteo precipitation buffer. The message states that the result is an estimate, not live traffic.

---

## Administrator — `/admin`

Every admin route requires a valid token **and** `role: "admin"`. A valid non-admin token receives `403`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/admin/stats` | Counts, revenue/booking summaries and recent activity |
| `GET` | `/admin/users` | User list; filter by `role`, `q` |
| `GET` | `/admin/users/:id` | User detail |
| `PATCH` | `/admin/users/:id` | Update role or active state |
| `DELETE` | `/admin/users/:id` | Deactivate a user |
| `GET` | `/admin/destinations` | All destinations, including unpublished |
| `POST` | `/admin/destinations` | Create destination |
| `PUT` | `/admin/destinations/:id` | Update destination |
| `DELETE` | `/admin/destinations/:id` | Delete destination |
| `GET` | `/admin/resorts` | All resorts |
| `POST` | `/admin/resorts` | Create resort |
| `PUT` | `/admin/resorts/:id` | Update resort |
| `DELETE` | `/admin/resorts/:id` | Delete resort |
| `GET` | `/admin/spa-services` | All spa services |
| `POST` | `/admin/spa-services` | Create spa service |
| `PUT` | `/admin/spa-services/:id` | Update spa service |
| `DELETE` | `/admin/spa-services/:id` | Delete spa service |
| `GET` | `/admin/activities` | All activities |
| `POST` | `/admin/activities` | Create activity |
| `PUT` | `/admin/activities/:id` | Update activity |
| `DELETE` | `/admin/activities/:id` | Delete activity |
| `GET` | `/admin/places` | All places |
| `POST` | `/admin/places` | Create place |
| `PUT` | `/admin/places/:id` | Update place |
| `DELETE` | `/admin/places/:id` | Delete place |
| `GET` | `/admin/guides` | All guides |
| `POST` | `/admin/guides` | Create guide |
| `PUT` | `/admin/guides/:id` | Update guide |
| `DELETE` | `/admin/guides/:id` | Delete guide |
| `GET` | `/admin/bookings` | All bookings; filter by `status`, `type`, `userId` |
| `PATCH` | `/admin/bookings/:id/status` | Set `pending`, `confirmed`, `completed` or `cancelled` |
| `GET` | `/admin/reviews` | All reviews, including hidden |
| `DELETE` | `/admin/reviews/:id` | Delete a review and recalculate ratings |
| `GET` | `/admin/contact-messages` | Contact inbox; filter by `status` |
| `PATCH` | `/admin/contact-messages/:id` | Set `new`, `read`, `replied` or `archived` |
| `DELETE` | `/admin/contact-messages/:id` | Delete a message |

Booking status changes create a notification for the owning traveller.

---

## Health check

```http
GET /api/health
```

```json
{ "success": true, "message": "Voyager API is running." }
```

Use this endpoint for local verification and deployment probes.
