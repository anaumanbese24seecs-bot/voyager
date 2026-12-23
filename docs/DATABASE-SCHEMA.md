# Voyager Database Schema

Database: MongoDB (Mongoose 9)  
Database name: `voyager` (default `mongodb://127.0.0.1:27017/voyager`)

All collections below are created by `server/src/models/*.js` and populated by `server/src/seed/seed.js`. MongoDB stores documents, so the “type” column shows the Mongoose type and the important runtime constraints.

## Entity relationship overview

```mermaid
erDiagram
  USER ||--o{ TRIP : owns
  USER ||--o{ BOOKING : makes
  USER ||--o{ REVIEW : writes
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ PUSHSUBSCRIPTION : registers
  USER ||--o{ DEPARTUREESTIMATE : has
  USER ||--o{ CONTACTMESSAGE : sends

  DESTINATION ||--o{ RESORT : contains
  DESTINATION ||--o{ SPASERVICE : contains
  DESTINATION ||--o{ ACTIVITY : contains
  DESTINATION ||--o{ PLACE : contains
  DESTINATION ||--o{ GUIDE : contains
  DESTINATION ||--o{ TRIP : destination

  RESORT ||--o{ SPASERVICE : hosts
  RESORT ||--o{ ACTIVITY : hosts

  TRIP ||--o{ ITINERARYITEM : plans
  TRIP ||--o{ BOOKING : groups
  TRIP ||--o{ DEPARTUREESTIMATE : recalculates
  TRIP ||--o{ REVIEW : receives

  BOOKING |o--|| ITINERARYITEM : mirrors
  ITINERARYITEM ||--o| DEPARTUREESTIMATE : tracked_by
  BOOKING ||--o{ NOTIFICATION : triggers
  TRIP ||--o{ NOTIFICATION : relates
  ITINERARYITEM ||--o{ NOTIFICATION : relates

  REVIEW }o--|| RESORT : targets
  REVIEW }o--|| SPASERVICE : targets
  REVIEW }o--|| ACTIVITY : targets
  REVIEW }o--|| DESTINATION : targets
  REVIEW }o--|| PLACE : targets
  REVIEW }o--|| TRIP : targets
```

The `Review` relationship is polymorphic: one `targetType` + `target` pair points at one of six collections. `Booking.service` is also polymorphic through `serviceModel`.

---

## 1. `users`

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, max 80 |
| `email` | String | Required, unique, lowercase, trimmed |
| `passwordHash` | String | Required, `select: false`; bcrypt hash |
| `phone` | String | Trimmed, default empty |
| `whatsappNumber` | String | Trimmed, default empty |
| `role` | String | Enum `user` / `admin`, default `user`, indexed |
| `avatar` | String | Default empty |
| `bio` | String | Max 500 |
| `budgetPreference` | Object | `min` Number ≥ 0, `max` Number ≥ 0, `currency` String; profile-level guide, separate from trip budgets |
| `travelPreferences.interests` | [String] | Default `[]` |
| `travelPreferences.dietary` | [String] | Default `[]` |
| `travelPreferences.travelStyle` | String | Default `slow` |
| `travelPreferences.wellnessGoals` | [String] | Default `[]` |
| `travelPreferences.alertChannels.inApp` | Boolean | Default `true` |
| `travelPreferences.alertChannels.calendar` | Boolean | Default `true` |
| `travelPreferences.alertChannels.whatsapp` | Boolean | Default `false` |
| `travelPreferences.alertChannels.email` | Boolean | Default `true` |
| `travelPreferences.alertChannels.browserPush` | Boolean | Default `false`; set to `true` after a device subscribes |
| `notificationPreferences.bookingReminders` | Boolean | Default `true` |
| `notificationPreferences.itineraryReminders` | Boolean | Default `true` |
| `notificationPreferences.departureReminders` | Boolean | Default `true` |
| `notificationPreferences.marketing` | Boolean | Default `false` |
| `savedPlaces` | [ObjectId] | References `places` |
| `isActive` | Boolean | Default `true` |
| `emailVerified` | Boolean | No default; a missing value (older accounts) counts as verified |
| `emailVerifiedAt` | Date | When the address was confirmed |
| `tokenVersion` | Number | Default 0; raised on password change or reset to end older sessions |
| `lastLoginAt` | Date | Updated on login |
| `createdAt` / `updatedAt` | Date | Mongoose timestamps |

Indexes: unique `email`; `role`.

---

## 2. `destinations`

| Field | Type | Constraints |
| --- | --- | --- |
| `name` | String | Required, max 120 |
| `slug` | String | Required, unique, lowercase |
| `country` | String | Required |
| `region` | String | Default empty |
| `tagline` | String | Max 180 |
| `description` | String | Required, max 2000 |
| `longDescription` | String | Max 10000 |
| `heroImage` | String | Default empty |
| `gallery` | [String] | Default `[]` |
| `bestSeason` | String | Default empty |
| `fromPricePKR` | Number | Required, ≥ 0 |
| `coordinates.lat` / `.lng` | Number | Required |
| `tags` | [String] | Default `[]` |
| `featured` | Boolean | Default `false`, indexed |
| `published` | Boolean | Default `true`, indexed |
| `ratingAverage` | Number | 0–5 |
| `ratingCount` | Number | ≥ 0 |

---

## 3. `resorts`

| Field | Type | Constraints |
| --- | --- | --- |
| `name` | String | Required, max 140 |
| `slug` | String | Required, unique, lowercase |
| `destination` | ObjectId | Required, references `destinations` |
| `shortDescription` / `description` | String | Description required, max 8000 |
| `address` | String | Default empty |
| `coordinates.lat` / `.lng` | Number | Required |
| `images` | [String] | Default `[]` |
| `amenities` | [String] | Default `[]` |
| `pricePerNight` | Number | Required, ≥ 0 |
| `currency` | String | Default `PKR` |
| `roomsAvailable` | Number | Default 10, ≥ 0 |
| `maxGuests` | Number | Default 2, ≥ 1 |
| `checkInTime` / `checkOutTime` | String | Defaults `14:00` / `11:00` |
| `featured` / `published` | Boolean | Indexed |
| `ratingAverage` / `ratingCount` | Number | Rating summary |

---

## 4. `spaservices`

| Field | Type | Constraints |
| --- | --- | --- |
| `name` | String | Required, max 140 |
| `slug` | String | Required, unique |
| `category` | String | Enum `Spa` / `Wellness` |
| `description` | String | Required, max 5000 |
| `shortDescription` | String | Max 300 |
| `durationMinutes` | Number | Required, ≥ 10 |
| `price` | Number | Required, ≥ 0 |
| `currency` | String | Default `PKR` |
| `location` | String | Required |
| `image` / `gallery` | String / [String] | Defaults |
| `benefits` / `includes` | [String] | Default `[]` |
| `destination` | ObjectId | References `destinations` |
| `resort` | ObjectId | References `resorts` |
| `slotTimes` | [String] | Default `['09:00','11:00','14:00','16:00']` |
| `availableDays` | [Number] | 0–6, default all days |
| `capacityPerSlot` | Number | Default 1, ≥ 1 |
| `blackoutDates` | [String] | Default `[]` |
| `featured` / `isActive` | Boolean | Indexed |
| `ratingAverage` / `ratingCount` | Number | Rating summary |

---

## 5. `activities`

Same booking shape as spa services, with these differences:

| Field | Type | Constraints |
| --- | --- | --- |
| `category` | String | Enum `Activity` / `Wellness` / `Dining` / `Outdoor` |
| `difficulty` | String | Enum `Easy` / `Moderate` / `Challenging` / `Not applicable` |
| `capacityPerSlot` | Number | Default 8 |
| `slotTimes` | [String] | Default `['08:00','10:00','16:00']` |

It also has `destination`, `resort`, `coordinates`, `durationMinutes`, `price`, `slotTimes`, `availableDays`, `blackoutDates`, `isActive` and rating fields.

---

## 6. `places`

| Field | Type | Constraints |
| --- | --- | --- |
| `name` | String | Required, max 180 |
| `slug` | String | Default empty |
| `category` | String | Enum `restaurant` / `cafe` / `attraction` / `park` / `hiking` / `amusement` / `other` |
| `destination` | ObjectId | References `destinations` |
| `coordinates.lat` / `.lng` | Number | Required |
| `address` | String | Default empty |
| `website` / `phone` | String | Default empty |
| `cuisine` / `dietary` | [String] | Default `[]` |
| `averageCost` | Number | Nullable, ≥ 0 |
| `priceLevel` | Number | 1–4 |
| `ratingValue` | Number | 0–5 |
| `ratingCount` | Number | ≥ 0 |
| `openingHours` | String | OSM-style text |
| `openingHoursSpecification` | [Object] | `dayOfWeek`, `opens`, `closes`, `closed` |
| `image` / `description` | String | Defaults |
| `source` | String | Enum `demo` / `openstreetmap` |
| `externalId` | String | Default empty |
| `isDemo` | Boolean | Default `false`; labelled in UI |
| `savedBy` | [ObjectId] | References `users` |

---

## 7. `guides`

| Field | Type | Constraints |
| --- | --- | --- |
| `title` | String | Required, max 180 |
| `slug` | String | Required, unique |
| `excerpt` | String | Required, max 400 |
| `content` | String | Required |
| `coverImage` | String | Default empty |
| `destination` | ObjectId | References `destinations` |
| `author` | String | Default `Voyager Journal` |
| `tags` | [String] | Default `[]` |
| `readMinutes` | Number | Default 5 |
| `published` | Boolean | Default `true`, indexed |
| `publishedAt` | Date | Default now |

---

## 8. `trips`

| Field | Type | Constraints |
| --- | --- | --- |
| `user` | ObjectId | Required, references `users`, indexed |
| `title` | String | Required, max 160 |
| `destination` | ObjectId | Required, references `destinations` |
| `startDate` / `endDate` | Date | Required |
| `accommodation.name` / `.address` | String | Default empty |
| `accommodation.resort` | ObjectId | References `resorts` |
| `accommodation.coordinates.lat` / `.lng` | Number | Used for departure routing |
| `totalBudget` | Number | Required, ≥ 0, default 0 |
| `currency` | String | Default `PKR` |
| `interests` / `dietaryPreferences` | [String] | Default `[]` |
| `notes` | String | Max 3000 |
| `coverImage` | String | Default empty |
| `status` | String | Enum `planning` / `upcoming` / `active` / `completed` / `cancelled`, indexed |
| `ratingAverage` / `ratingCount` | Number | Trip-review summary |

---

## 9. `itineraryitems`

| Field | Type | Constraints |
| --- | --- | --- |
| `trip` | ObjectId | Required, references `trips`, indexed |
| `user` | ObjectId | Required, references `users`, indexed |
| `date` | Date | Required, indexed |
| `startTime` | String | Required, `HH:MM` |
| `endTime` | String | Default empty |
| `title` | String | Required, max 180 |
| `type` | String | Enum `spa` / `activity` / `resort` / `restaurant` / `place` / `transport` / `external` / `note` |
| `location.name` / `.address` | String | Default empty |
| `location.coordinates.lat` / `.lng` | Number | Used for weather/traffic departure advice |
| `estimatedCost` | Number | Default 0, ≥ 0 |
| `expenseCategory` | String | Enum `accommodation` / `spa` / `activity` / `restaurant` / `transportation` / `other` |
| `booking` | ObjectId | References `bookings`; one item per booking |
| `status` | String | Enum `planned` / `pending` / `confirmed` / `cancelled` / `completed` |
| `notes` | String | Max 2000 |
| `sourceId` | ObjectId | Optional catalogue/booking source |
| `sourceModel` | String | Enum `SpaService` / `Activity` / `Resort` / `Place` / `Booking` / empty |
| `isExternal` | Boolean | Default `false` |
| `sortOrder` | Number | Default 0 |

Index: `{ trip, date, startTime }`.

---

## 10. `bookings`

| Field | Type | Constraints |
| --- | --- | --- |
| `user` | ObjectId | Required, references `users` |
| `trip` | ObjectId | References `trips` (optional) |
| `type` | String | Enum `spa` / `activity` / `resort` / `external` |
| `provider` | String | Required, default `Voyager` |
| `serviceModel` | String | Enum `SpaService` / `Activity` / `Resort` / empty |
| `service` | ObjectId | `refPath: serviceModel` (polymorphic) |
| `serviceName` | String | Required |
| `destination` | ObjectId | References `destinations` |
| `date` | Date | Required, indexed |
| `endDate` | Date | Used for resort stays |
| `startTime` / `endTime` | String | `HH:MM` |
| `guests` | Number | 1–20, default 1 |
| `rooms` | Number | Default 1, ≥ 1; rooms reserved by a resort stay |
| `totalCost` | Number | ≥ 0 |
| `currency` | String | Default `PKR` |
| `status` | String | Enum `pending` / `confirmed` / `cancelled` / `completed` |
| `referenceNumber` | String | Max 120 |
| `externalUrl` | String | Default empty |
| `notes` | String | Max 2000 |
| `cancellationReason` | String | Max 1000 |
| `itineraryItem` | ObjectId | References `itineraryitems` |
| `cancelledAt` | Date | Set on cancellation |

---

## 11. `reviews`

| Field | Type | Constraints |
| --- | --- | --- |
| `user` | ObjectId | Required, references `users` |
| `targetType` | String | Enum `Resort` / `SpaService` / `Activity` / `Destination` / `Place` / `Trip` |
| `target` | ObjectId | Polymorphic reference chosen by `targetType` |
| `rating` | Number | Required, 1–5 |
| `title` | String | Max 140 |
| `body` | String | Required, max 3000 |
| `visitDate` | Date | Optional |
| `isVisible` | Boolean | Default `true` |

Unique compound index: `{ user, targetType, target }` — prevents duplicate reviews.  
Server-side eligibility is enforced in `reviewController.js`, not only in the UI.

---

## 12. `notifications`

| Field | Type | Constraints |
| --- | --- | --- |
| `user` | ObjectId | Required, references `users`, indexed |
| `type` | String | Enum `booking_reminder` / `itinerary_reminder` / `departure_reminder` / `departure_change` / `booking_update` / `system` |
| `title` / `body` | String | Required, max 180 / 1200 |
| `relatedBooking` / `relatedTrip` / `relatedItineraryItem` | ObjectId | Optional references |
| `scheduledFor` | Date | Required, indexed |
| `channels` | [Object] | Per-channel status (see below) |
| `readAt` / `dismissedAt` | Date | Null until acted on |
| `dedupeKey` | String | Required, **unique** — prevents duplicate reminders |
| `meta` | Mixed | Extra delivery/departure metadata |

`channels[]` subdocument:

| Field | Type | Constraints |
| --- | --- | --- |
| `channel` | String | Enum `inApp` / `email` / `calendar` / `whatsapp` / `browserPush` |
| `status` | String | Enum `pending` / `sent` / `ready` / `skipped` / `failed` |
| `sentAt` / `lastAttemptAt` | Date | Delivery timestamps |
| `attempts` | Number | ≥ 0 |
| `detail` | String | Human-readable provider result |

Indexes: `{ user, scheduledFor }`; `{ scheduledFor, 'channels.channel', 'channels.status' }`.

---

## 13. `pushsubscriptions`

| Field | Type | Constraints |
| --- | --- | --- |
| `user` | ObjectId | Required, references `users`, indexed |
| `endpoint` | String | Required, **unique** |
| `keys.p256dh` | String | Required |
| `keys.auth` | String | Required |
| `userAgent` | String | Default empty |
| `lastUsedAt` | Date | Default now |
| `createdAt` / `updatedAt` | Date | Timestamps |

Expired endpoints are deleted automatically when the push service returns 404/410.

---

## 14. `departureestimates`

| Field | Type | Constraints |
| --- | --- | --- |
| `user` | ObjectId | Required, references `users` |
| `trip` | ObjectId | Required, references `trips` |
| `itineraryItem` | ObjectId | Required, references `itineraryitems` |
| `leaveAt` | Date | Required — current advised departure |
| `previousLeaveAt` | Date | Previous value used for comparison |
| `routeMinutes` | Number | Required, ≥ 0 |
| `trafficDelayMinutes` | Number | ≥ 0 |
| `bufferMinutes` | Number | Weather buffer, ≥ 0 |
| `source` | String | e.g. `tomtom-live-traffic`, `osrm-route-estimate` |
| `liveTraffic` | Boolean | `true` only when a real traffic provider was used |
| `weatherProbability` / `weatherDescription` | Number / String | Forecast at the origin |
| `lastCheckedAt` | Date | Default now |

Unique compound index: `{ user, itineraryItem }` — one tracked estimate per item.

---

## 15. `contactmessages`

| Field | Type | Constraints |
| --- | --- | --- |
| `name` | String | Required, max 100 |
| `email` | String | Required, lowercase |
| `phone` | String | Required, max 40 |
| `subject` | String | Required, max 180 |
| `message` | String | Required, max 5000 |
| `user` | ObjectId | Optional reference to `users` |
| `status` | String | Enum `new` / `read` / `replied` / `archived`, default `new` |

---

## 16. `authtokens`

Email verification and password reset links. Only a SHA-256 hash of each token is stored.

| Field | Type | Constraints |
| --- | --- | --- |
| `user` | ObjectId | Required reference to `users` |
| `type` | String | `verify_email` or `reset_password` |
| `tokenHash` | String | Required, unique |
| `expiresAt` | Date | Required; MongoDB deletes the record after this time |

Deleted as soon as it is used, so each link works once.

---

## 17. `emailmessages`

Outbox for booking, reminder, welcome and contact emails. Emails with secret links are never stored.

| Field | Type | Constraints |
| --- | --- | --- |
| `dedupeKey` | String | Required, unique; stops an event being emailed twice |
| `user` | ObjectId | Optional reference to `users` |
| `to` / `template` | String | Required |
| `data` | Mixed | Values shown in the email |
| `status` | String | `pending`, `sending`, `sent`, `failed` or `skipped` |
| `attempts` / `nextAttemptAt` / `lockedAt` | Number / Date / Date | Retry state |
| `sentAt` / `providerId` | Date / String | Set only after Gmail accepts the message |
| `detail` | String | Reason for the current status |

---

## Seed data

`cd server && npm run seed` clears only Voyager collections and recreates:

- 2 users: `traveler@voyager.example` / `Traveler123!`, `admin@voyager.example` / `Admin123!`
- 4 destinations, 4 resorts, 12 bookable experiences, 3 guides, demonstration places
- 1 upcoming trip with resort/spa/activity/external bookings and itinerary items
- 1 completed trip with a completed activity booking (for review eligibility)
- Sample reviews, including a trip review
- 1 contact message

`PushSubscription` and `DepartureEstimate` are also cleared so a fresh demonstration starts without stale delivery state.
