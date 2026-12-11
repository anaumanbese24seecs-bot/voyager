# Database scripts and sample data

Voyager uses MongoDB with Mongoose. The complete, repeatable seed script is part of the server source:

- Seed script: [`server/src/seed/seed.js`](../server/src/seed/seed.js)
- Models: [`server/src/models/`](../server/src/models/)
- Schema and ER documentation: [`docs/DATABASE-SCHEMA.md`](../docs/DATABASE-SCHEMA.md)
- Database connection: `MONGODB_URI`, default `mongodb://127.0.0.1:27017/voyager`

## Run the seed

Start MongoDB, then:

```bash
cd server
npm install
copy .env.example .env      # Windows
# cp .env.example .env      # macOS / Linux
npm run seed
```

`npm run seed` drops only Voyager collections and recreates the sample data. It does not touch other databases.

## What the seed creates

- 2 accounts:
  - Traveller — `traveler@voyager.example` / `Traveler123!`
  - Administrator — `admin@voyager.example` / `Admin123!`
- 4 destinations (Amalfi Coast, Hunza Valley, Greek Islands, Bali)
- 4 resorts, 6 spa/wellness services and 6 activities (12 bookable experiences)
- 3 travel guides and labelled demonstration places for Explore Nearby
- One upcoming trip with resort, spa, activity and external bookings plus itinerary items
- One completed trip with a completed activity booking, eligible for a trip review and a service review
- Sample reviews (including a trip review) and one contact message

Dates are generated relative to the time the seed runs. Re-seed before a demonstration so the upcoming trip is in the future.

## Collections

`users`, `destinations`, `resorts`, `spaservices`, `activities`, `places`, `guides`, `trips`, `itineraryitems`, `bookings`, `reviews`, `notifications`, `pushsubscriptions`, `departureestimates`, `contactmessages`.

## Reset without reseeding

To remove all Voyager data without recreating it, use `mongosh`:

```javascript
use voyager
db.dropDatabase()
```

Then run `npm run seed` again.

## Verification scripts

With the API running and the database seeded:

```bash
cd server
npm run test:smoke       # read-only smoke test, 15 checks
npm run test:acceptance  # 32 API acceptance checks; cleans up its own records
```
