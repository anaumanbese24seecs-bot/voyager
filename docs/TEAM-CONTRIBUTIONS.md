# Team Contributions and Version Control Evidence

This file records the actual Git history and contribution evidence for the final merged repository. It is based on `git log`, `git shortlog`, the branch history and the GitHub Contributors page captured on 11 December 2026.

## Repository

- Shared repository: <https://github.com/anaumanbese24seecs-bot/voyager>
- Default branch: `main` (tracks `origin/main`)
- Feature branches merged into `main`: `amina-backend`, `amina-frontend`, `mahnoor-database`, `ui-redesign`
- Merge commits on `main`:
  - `e416c59` — Merge branch `amina-backend`
  - `ee9a2ff` — Merge branch `amina-frontend`
  - `a3dbf80` — Merge branch `mahnoor-database`
  - `5e79388` — Merge branch `ui-redesign`

## Verified contributor list

GitHub Contributors page (captured 11 December 2026; merge commits excluded):

| GitHub / Git identity | Commits | Lines added / removed | Evidence |
| --- | ---: | ---: | --- |
| `anaumanbese24seecs-bot` (Amina) | 23 | +1,733 / −54 | Backend and frontend feature commits |
| `mahnooooramjad` (Mahnoor) | 7 | +390 / −32 | Database, schema and security commits |
| `RabiaAshfaq11` (Rabia) | 2 | +8,464 / −624 | UI redesign and destination pages |
| `amina-commits` (initial identity) | 1 | +30,164 | `d380db2 Initial commit` |

## Verified branch history

### `amina-backend` — 17 commits

Configuration and acceptance-test setup, followed by 16 focused backend commits covering:

- push subscription and departure estimate models;
- notification delivery state and browser push;
- reminder scheduler and server bootstrap;
- TomTom traffic adapter and OSRM fallback;
- optional WhatsApp delivery;
- reminder synchronisation and departure-change detection;
- notification and push API endpoints;
- profile budget preferences and browser-push preferences;
- trip rating aggregates and gated review eligibility;
- idempotent booking-to-itinerary synchronisation;
- weather descriptions and completed-trip seed data.

### `amina-frontend` — 6 commits

- favicon and push service worker registration;
- accessible layout, contrast and focus styles;
- reminder/browser-push controls;
- profile budget and push preferences;
- trip budget prefill and gated review UI;
- accessible Contact heading.

### `mahnoor-database` — 7 commits

1. `ada17c7` — connection event handling and timeouts
2. `97225b7` — booking/itinerary end-time and date-range validation
3. `b14c5d8` — scheduling-field validation on services, resorts and places
4. `f3187ca` — indexes for review, notification, place, contact and booking queries
5. `7da6296` — never serialise `passwordHash` in User JSON
6. `d0fb4f4` — production seed guard and collection summary
7. `7aea60b` — database collections, relationships and indexes documentation

### `ui-redesign` — 2 commits

1. `b3f759a` — Figma Make UI redesign (Voyager Atlas, postcard homepage, auth and trip-planner layouts)
2. `93780e6` — destination pages

The intended integration scope is documented in `Voyager_Frontend_UI_Backend_Handoff.docx`.

## Merge-conflict resolution

The only textual conflict was in `server/src/seed/seed.js`:

- `amina-backend` had added `PushSubscription` and `DepartureEstimate` clearing.
- `mahnoor-database` had introduced a shared `MODELS` list, index initialisation and a production guard.

Resolution: kept Mahnoor's `MODELS`-based clear/index flow and added `PushSubscription` and `DepartureEstimate` to that list. The notification, user, CSS, route and document changes auto-merged. After the merges, `npm run seed`, `npm run test:acceptance`, `npm run test:smoke` and `npm run build` were rerun on `main`.

## Contribution table

| Member | Responsibilities | Pages and features completed |
| --- | --- | --- |
| **Amina Nauman** | Repository owner; backend APIs, reminders/push/scheduler, traffic/weather, review gating, client integration, tests and documentation | 23 commits on `amina-backend` and `amina-frontend`; full MERN implementation, A3 refinement fixes, client A3 controls, acceptance/smoke tests and this report |
| **Mahnoor Amjad** | Database design, connection resilience, schema validation, indexes, seed safety and server-side security | 7 commits on `mahnoor-database`; connection handling, model indexes and validation, password-hash serialisation fix, production seed guard and database documentation |
| **Rabia Ashfaq** (Lead) | UI/UX, visual identity, responsive editorial layouts, destination pages, itinerary dashboard visuals and wireframes | 2 commits on `ui-redesign`; the merged Voyager Atlas, postcard homepage, redesigned auth screens, My Voyages and Trip Planner layouts |

## Verification commands

```bash
git log --oneline --graph --all
git shortlog -sne --all
git log --oneline --merges main
```

The report includes the GitHub Contributors screenshot showing all three members and their commit counts.

## Git hygiene

- `.env` files are ignored; only `.env.example` files are tracked.
- `node_modules/`, `client/dist/` and temporary artefacts are ignored.
- No credentials, private VAPID keys or database dumps are committed.
- The report includes the repository link above.
