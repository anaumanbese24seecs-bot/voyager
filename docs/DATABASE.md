# Voyager — Database Guide

Voyager stores its data in MongoDB and uses Mongoose (`server/src/models/`) to define each collection's fields, validation rules and indexes. This guide describes every collection, how they link to each other, which indexes exist and why, and how to load the demo data.

---

## 1. Connection

The API connects in `server/src/config/db.js` using `MONGODB_URI` from `server/.env` (see `server/.env.example`; the default is `mongodb://127.0.0.1:27017/voyager`).

- If MongoDB cannot be reached, the connection fails after **10 seconds** with a clear message, instead of the driver's 30-second default.
- An empty `MONGODB_URI` is rejected straight away with a message pointing to `.env.example`.
- Any username and password in the connection string are hidden (`//***:***@`) before it is logged.
- After a successful first connection, disconnects and reconnects are logged.

---

## 2. Collections at a glance

| Model | Collection | Holds |
|---|---|---|
| User | `users` | Traveller and admin accounts |
| Destination | `destinations` | Countries/regions travellers can visit |
| Resort | `resorts` | Bookable accommodation |
| SpaService | `spaservices` | Bookable spa and wellness treatments |
| Activity | `activities` | Bookable experiences (dining, outdoor, wellness) |
| Place | `places` | Restaurants, cafés and sights (demo data or saved from OpenStreetMap) |
| Guide | `guides` | Travel articles |
| Trip | `trips` | A traveller's planned trip |
| ItineraryItem | `itineraryitems` | One scheduled entry in a trip's day-by-day plan |
| Booking | `bookings` | A reservation for a resort, spa service, activity or external provider |
| Review | `reviews` | A traveller's rating of a resort, service, place, destination or trip |
| Notification | `notifications` | Reminders and booking updates sent to a user |
| ContactMessage | `contactmessages` | Messages sent through the contact form |

Every collection has `createdAt` and `updatedAt` timestamps.

---

## 3. Relationships

```
User ──< Trip ──< ItineraryItem >── Booking >── SpaService | Activity | Resort
 │        │                                         │
 │        └── Destination ──< Resort ──< SpaService / Activity
 │
 ├──< Booking            ├──< Review >── Resort | SpaService | Activity | Destination | Place | Trip
 ├──< Notification       └──< ContactMessage (optional user)
 └── savedPlaces >──< Place.savedBy
```

`A ──< B` means one A has many B. Most links are a single `ObjectId` with `ref`. Two links are **polymorphic** (`refPath`): the document stores the target's id plus the name of the model it belongs to.

- `Booking.service` → the model named in `Booking.serviceModel` (`SpaService`, `Activity`, `Resort`, or empty for external bookings).
- `Review.target` → the model named in `Review.targetType`.

`User.savedPlaces` and `Place.savedBy` are kept in step by the API when a place is saved or removed.

---

## 4. Collections in detail

Fields marked **req** are required. Only the key fields are listed; see the model files for the rest.

### users (User)
- `name` **req** (max 80), `email` **req**, unique, stored lowercase, must look like an email.
- `passwordHash` **req**: bcrypt hash (12 rounds). Not loaded unless a query asks for `+passwordHash`, and never included in JSON output.
- `role`: `user` | `admin` (default `user`).
- `travelPreferences` (interests, dietary, travel style, wellness goals, alert channels) and `notificationPreferences` (booking/itinerary/departure reminders, marketing).
- `savedPlaces` → Place[]. `isActive`, `lastLoginAt`.
- Indexes: `{email}` unique (login and no duplicate accounts); `{role}` (admin user filters).

### destinations (Destination)
- `name` **req**, `slug` **req** unique, `country` **req**, `description` **req**, `fromPricePKR` **req** (≥ 0), `coordinates.lat/lng` **req**.
- `featured`, `published`, `ratingAverage` (0–5), `ratingCount`.
- Indexes: `{slug}` unique (detail page URLs); `{featured}`, `{published}` (home page and listings); text index on name/description/region/country (defined for keyword search; the current API searches with case-insensitive regex instead).

### resorts (Resort)
- `name` **req**, `slug` **req** unique, `destination` **req** → Destination, `description` **req**, `coordinates` **req**, `pricePerNight` **req** (≥ 0).
- `roomsAvailable` (≥ 0), `maxGuests` (≥ 1).
- `checkInTime` (default `14:00`) and `checkOutTime` (default `11:00`) must be **HH:MM**.
- Indexes: `{slug}` unique; `{destination}` (resorts for one destination); `{featured}`, `{published}`; text index (as for destinations).

### spaservices (SpaService) and activities (Activity)
These two share a scheduling design.
- `name` **req**, `slug` **req** unique, `description` **req**, `durationMinutes` **req** (≥ 10), `price` **req** (≥ 0), `location` **req**.
- `category`: SpaService `Spa` | `Wellness`; Activity `Activity` | `Wellness` | `Dining` | `Outdoor`. Activity also has `difficulty`: `Easy` | `Moderate` | `Challenging` | `Not applicable`.
- `destination` → Destination, `resort` → Resort (both optional).
- Scheduling: `slotTimes` (each **HH:MM**), `availableDays` (whole numbers **0–6**, 0 = Sunday), `capacityPerSlot` (≥ 1), `blackoutDates` (each **YYYY-MM-DD**).
- Indexes: `{slug}` unique; `{category}`, `{destination}`, `{resort}`, `{featured}`, `{isActive}` (listing filters); text index.

### places (Place)
- `name` **req**, `category` **req**: `restaurant` | `cafe` | `attraction` | `park` | `hiking` | `amusement` | `other`, `coordinates` **req**.
- `source`: `demo` | `openstreetmap`; `externalId` (the OpenStreetMap id); `isDemo`.
- `openingHours`: free text as supplied by OpenStreetMap (e.g. `Mo-Fr 09:00-17:00`); not validated.
- `openingHoursSpecification`: one row per day with `dayOfWeek` (0–6), `opens` and `closes` (both **HH:MM**), `closed`. Used for the "open now" check.
- `priceLevel` (1–4), `ratingValue` (0–5), `savedBy` → User[].
- Indexes: `{category}`, `{destination}` (map filters); `{source, externalId}`; `{externalId}` (find an already-saved OpenStreetMap place so it is not saved twice); text index.

### guides (Guide)
- `title`, `slug` (unique), `excerpt`, `content` all **req**; `destination` → Destination; `published`, `publishedAt`.
- Indexes: `{slug}` unique (article URLs); `{destination}`; `{published}`; `{published, publishedAt: -1}` (published guides, newest first); text index.

### trips (Trip)
- `user` **req** → User, `title` **req** (max 160), `destination` **req** → Destination, `startDate` and `endDate` **req**, `totalBudget` **req** (≥ 0).
- `accommodation` (name, address, optional `resort` → Resort, coordinates).
- `status`: `planning` | `upcoming` | `active` | `completed` | `cancelled`.
- The API rejects an `endDate` before `startDate`.
- Indexes: `{user}`, `{status}`, `{user, startDate}` (a user's trips in date order).

### itineraryitems (ItineraryItem)
- `trip` **req** → Trip, `user` **req** → User, `date` **req**, `title` **req** (max 180).
- `startTime` **req**, **HH:MM**. `endTime` optional, **HH:MM** when set; it may be earlier than `startTime` when an item runs past midnight.
- `type`: `spa` | `activity` | `resort` | `restaurant` | `place` | `transport` | `external` | `note`.
- `expenseCategory`: `accommodation` | `spa` | `activity` | `restaurant` | `transportation` | `other`.
- `status`: `planned` | `pending` | `confirmed` | `cancelled` | `completed`.
- `booking` → Booking (when the item was booked); `sourceId` + `sourceModel` (`SpaService` | `Activity` | `Resort` | `Place` | `Booking`) record what it was created from.
- Indexes: `{trip}`, `{user}`, `{date}`, `{type}`, `{status}`; `{trip, date, startTime}` (a trip's plan in day and time order).

### bookings (Booking)
- `user` **req** → User, `trip` → Trip, `type` **req**: `spa` | `activity` | `resort` | `external`.
- `serviceModel` + `service`: polymorphic link to the booked SpaService/Activity/Resort; `serviceName` **req**, `provider` **req**.
- `date` **req**; `endDate` optional but **cannot be before `date`** (used for resort stays).
- `startTime` and `endTime` optional, **HH:MM** when set. `endTime` is **not** required to be after `startTime`: a resort stay runs 14:00 to 11:00, and service times wrap past midnight.
- `guests` (1–20), `totalCost` (≥ 0), `status`: `pending` | `confirmed` | `cancelled` | `completed`.
- `itineraryItem` → ItineraryItem; `cancellationReason`, `cancelledAt`.
- Indexes:
  - `{serviceModel, service, date, startTime, status}`: the availability check counting existing bookings for one service slot.
  - `{user, date}`: a user's bookings in date order.
  - `{createdAt: -1}`: admin booking list, newest first.
  - `{user}`, `{trip}`, `{type}`, `{date}`, `{status}`: single-field filters.

### reviews (Review)
- `user` **req** → User; `targetType` **req**: `Resort` | `SpaService` | `Activity` | `Destination` | `Place` | `Trip`; `target` **req** (polymorphic).
- `rating` **req** (1–5), `body` **req** (max 3000), `isVisible` (default `true`; only visible reviews are shown and counted).
- After a review changes, the target's `ratingAverage` / `ratingCount` are recalculated from its visible reviews.
- Indexes:
  - `{user, targetType, target}` **unique**: one review per user per item.
  - `{targetType, target, isVisible, createdAt: -1}`: an item's visible reviews, newest first, and the rating recalculation.
  - `{user}`, `{targetType}`, `{target}`: single-field filters.

### notifications (Notification)
- `user` **req** → User; `type` **req**: `booking_reminder` | `itinerary_reminder` | `departure_reminder` | `booking_update` | `system`.
- `title` **req**, `body` **req**, `scheduledFor` **req**; optional links to Booking, Trip and ItineraryItem.
- `channels`: one entry per channel (`inApp` | `email` | `calendar` | `whatsapp`) with its delivery status (`pending` | `sent` | `skipped` | `failed`).
- `readAt`, `dismissedAt`; `dedupeKey` **req** unique.
- Indexes:
  - `{dedupeKey}` **unique**: the same reminder is never created twice.
  - `{user, scheduledFor: -1}`: a user's notification list, newest first.
  - `{user, readAt}`: unread count and mark-as-read.
  - `{user}`, `{type}`, `{scheduledFor}`: single-field filters.

### contactmessages (ContactMessage)
- `name`, `email`, `phone`, `subject`, `message` all **req**; `user` → User when the sender was logged in.
- `status`: `new` | `read` | `replied` | `archived`.
- Indexes: `{createdAt: -1}` (admin inbox, newest first); `{status, createdAt: -1}` (inbox filtered by status); `{status}`.

---

## 5. Validation rules summary

| Rule | Where | Why |
|---|---|---|
| Times are 24-hour **HH:MM** (`09:00`, not `9:00`) | Booking start/end, ItineraryItem start/end, SpaService/Activity `slotTimes`, Resort check-in/out, Place `opens`/`closes` | Availability and "open now" logic compare these as exact strings, so `9:00` would silently never match `09:00`. |
| An end time may be earlier than the start time | Booking, ItineraryItem | Resort stays (14:00 → 11:00) and services that run past midnight. |
| `Booking.endDate` ≥ `Booking.date` | Booking | A stay cannot end before it starts. |
| `availableDays` are whole numbers 0–6 | SpaService, Activity | Matched against the requested date's UTC weekday (`getUTCDay()`, 0 = Sunday). |
| `blackoutDates` are **YYYY-MM-DD** | SpaService, Activity | Compared as strings with the requested date. |
| Unique email, slugs, dedupe keys, one review per user per item | User, Destination, Resort, SpaService, Activity, Guide, Notification, Review | Enforced by unique indexes. |
| `passwordHash` never appears in JSON | User | Protects the hash even if a route returns a user loaded with `+passwordHash`. |

Empty strings are still allowed for optional times.

---

## 6. Seeding demo data

```bash
cd server
npm run seed
```

The seed (`server/src/seed/seed.js`):

1. **Refuses to run when `NODE_ENV=production`**, before connecting.
2. Prints which database it is about to wipe, with any password hidden.
3. **Deletes all documents** in every collection above, then waits for all indexes to be built so unique rules apply from the first insert.
4. Creates the demo data and prints the number of documents in each collection.

What it creates:

| Collection | Count | Contents |
|---|---|---|
| users | 2 | `traveler@voyager.example` / `Traveler123!` and `admin@voyager.example` / `Admin123!` |
| destinations | 4 | The Amalfi Coast, Hunza Valley, Greek Islands, Ubud (Bali) |
| resorts | 4 | One per destination |
| spaservices | 6 | Treatments with slot times |
| activities | 6 | Wellness dining, nature walk, sunset hike, kayak picnic, cooking class, sound healing |
| places | 14 | Demonstration restaurants, cafés and sights with opening hours |
| guides | 3 | Travel articles |
| trips | 1 | "Pakistan Wellness Retreat" for the traveller, from 3 to 7 days after the day you seed |
| bookings | 5 | Resort stay, spa, yoga, walk and an external flight |
| itineraryitems | 6 | The trip's day-by-day plan |
| reviews | 3 | Sample ratings |
| notifications | 0 | Created later by the reminder scheduler |
| contactmessages | 1 | A sample enquiry |

Re-running the seed always resets the database to this state, which the smoke test (`npm run test:smoke`, see [TESTING.md](TESTING.md)) relies on.
