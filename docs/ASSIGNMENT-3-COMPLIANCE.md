# Assignment 3 — Compliance and Requirement Mapping

Course: CS344 Web Engineering  
Project: Voyager — Wellness Travel Planner  
Authority: `Assignment 3 – Website Implementation.pdf` (4 pages) and the original SRS (`Assignment1_Amina_Mahnoor_Rabia.docx`).

This document records what the source code actually implements. It is deliberately conservative: externally credential-gated behaviour is marked as implemented-but-gated. The Git history now contains commits from all three members and the four branches are merged into `main`; the remaining limitation is that the merges were performed locally rather than through GitHub pull requests.

---

## 1. Assignment 3 rubric

| Rubric requirement | Current implementation | Missing work / limitation | Action taken | Status |
| --- | --- | --- | --- | --- |
| **Review and Refine (3)** — restate concept, list changes since Assignment 2, justify implemented SRS requirements, list omitted work as future work | Assignment 1 SRS and Assignment 2 prototype preserved; the merged changes, the approved UI redesign and all 12 implemented SRS requirements are documented in the report and `docs/FEATURE-COVERAGE.md` | None; visual redesign deviations are explicitly documented | Report regenerated from the merged code and screenshots; omissions listed under Future Work | Implemented |
| **Front-End Implementation (9)** — at least four sitemap pages including Home, follow wireframes/palette/typography, semantic HTML5, external CSS, responsive, consistent navigation, accessibility | 28 page routes plus two legacy redirects and a 404, including Home, the Atlas destination pages, Resorts/Spa/Activity details, Guides, Explore Nearby, Contact, auth and recovery, My Voyages, Create Trip, Trip Planner, Bookings, Notifications, Profile and Admin. `index.css`, `extension.css` and `voyages.css` are external. Semantic landmarks, labelled forms, skip link, focus styles and responsive layouts are present. Rabia's approved editorial redesign and its deviations are documented in the report and handoff document | No automated axe/Lighthouse run; accessibility checks are manual | Accessibility pass and 62 responsive screenshots at desktop/mobile/tablet | Implemented (manual verification) |
| **Dynamic Functionality (10)** — at least two server-side features with persistent storage | Authentication, trips, itinerary CRUD, bookings, reviews, notifications, push subscriptions, departure estimates, budget aggregation, nearby places, admin CRUD — all persisted in MongoDB through Express | No payment processing; external booking sync intentionally absent | Acceptance test covers 32 API scenarios | Implemented |
| **Version Control and Team Collaboration (3)** — shared repository, meaningful commits from every member, branches/PRs where possible, contribution table | Shared repository at `https://github.com/anaumanbese24seecs-bot/voyager`; `main` contains four merged feature branches (`amina-backend`, `amina-frontend`, `mahnoor-database`, `ui-redesign`). GitHub Contributors reports 23 commits by Amina, 7 by Mahnoor and 2 by Rabia, plus the initial commit | Pull requests were not opened through the GitHub UI; branches were merged locally and pushed. The seed/model conflict was resolved and the merged tree was retested | Branch history, merge commits, contribution table and GitHub Contributors screenshot included | **Implemented** |
| **Report (5)** — 4–6 page PDF with seven required sections, screenshots, schema, contribution table, challenges | Editable report source and PDF generated at `docs/submission/` | Final length and page count must be checked after PDF rendering | Verified 6-page A4 PDF (`docs/submission/Voyager_Assignment_3_Report.pdf`) updated for the merged code, with no clipped text, readable diagrams, 62 UI captures, database schema and all seven sections | Implemented |

---

## 2. Original SRS functional requirements

| ID | SRS requirement | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- |
| FR1 | Guests browse home, resort, spa, activity, destination pages and galleries without an account | Public React routes + public Express read APIs for destinations, resorts, spa services, activities and guides | `client/src/App.jsx`, `server/src/routes/contentRoutes.js` | Implemented |
| FR2 | Register, log in/out, edit profile (preferences, budget, contact numbers, alert channels); account required for itinerary | JWT auth, bcrypt hashing, `PUT /api/auth/me`, profile-level `budgetPreference`, alert-channel preferences | `authController.js`, `User.js`, `Profile.jsx` | Implemented |
| FR3 | Create a trip (destination, dates, accommodation, budget) and view it as a timeline/calendar dashboard | Trip model + protected CRUD; dashboard with day-grouped timeline, weather, budget and `.ics` export | `tripController.js`, `TripDashboard.jsx` | Implemented |
| FR4 | Request/book resort services; bookings recorded and automatically added to the itinerary; no payment | Booking controller creates/updates one itinerary item per booking, links `booking.itineraryItem`, keeps statuses consistent on cancellation | `bookingController.js`, `attachItineraryItem()` | Implemented |
| FR5 | Redirect to external sites and let users log those bookings manually | External booking type with provider allow-list, reference number, external URL and manual-sync warning | `bookingController.js`, `Bookings.jsx` | Implemented |
| FR6 | Discover nearby restaurants/places on a map, filter by budget, cuisine, halal, distance, rating, add to itinerary | Overpass + Nominatim + Leaflet map, filters, save-place and add-to-trip actions; labelled demo fallback | `placeController.js`, `ExploreNearby.jsx`, `placesService.js` | Implemented (external services) |
| FR7 | Set a trip budget and see spending against it; filter/sort by budget | Server-side MongoDB aggregation by expense category; budget card and category breakdown | `budgetService.js`, `TripDashboard.jsx` | Implemented |
| FR8 | Reminders by in-app/phone notification, calendar event and WhatsApp; users choose channels | In-app notification centre, `.ics` calendar export, browser push (VAPID + service worker), optional WhatsApp template delivery, background scheduler, per-channel statuses, dedupe keys, retries | `notificationService.js`, `notificationScheduler.js`, `pushService.js`, `whatsappService.js`, `Notifications.jsx`, `sw.js` | Implemented; WhatsApp/push delivery credential-gated |
| FR9 | Recalculate departure time using live traffic and weather; notify if it changes | Optional TomTom `traffic=true` live-traffic routing; OSRM fallback explicitly labelled as an estimate; weather buffer; `DepartureEstimate` previous/current comparison; `departure_change` notification at ≥5 minutes | `trafficService.js`, `notificationService.js`, `DepartureEstimate.js` | Implemented; live-traffic mode not executed without a TomTom key |
| FR10 | Rate and review completed services and trips | Reviews for resorts, spa services, activities, destinations, places and trips; server-side eligibility: completed booking for services, ownership + ended/completed trip for trips; duplicate prevention | `reviewController.js`, `ReviewSection.jsx`, `TripDashboard.jsx` | Implemented |
| FR11 | Admins add/edit/remove services, slots, prices, content; view bookings and ratings | Admin dashboard, CRUD for destinations/resorts/spa/activities/places/guides, booking status updates, user management, review moderation, contact inbox | `adminRoutes.js`, `Admin.jsx`, admin controllers | Implemented |
| FR12 | Users edit/cancel itinerary items and receive confirmation | Item create/update/delete endpoints; cancellation cascades to a linked booking; toast/inline confirmation in the UI | `tripController.js`, `TripDashboard.jsx` | Implemented |

---

## 3. Gaps verified in the original implementation and fixed

| Gap | Verification finding | Fix |
| --- | --- | --- |
| FR8 multi-channel reminders | Notifications recorded email/WhatsApp as “pending” or generic text without real delivery, no scheduler, no push | Added `web-push`, `PushSubscription`, service worker, VAPID config, delivery scheduler, retries, honest channel statuses |
| FR9 traffic/weather recalculation | OSRM route time used without a traffic provider; no previous-vs-current comparison or change notification | Added TomTom traffic adapter with OSRM fallback, `DepartureEstimate` history and `departure_change` notifications |
| FR10 trip reviews | No trip review target or UI; reviews were only loosely gated | Added Trip as a review target, eligibility endpoint, completed-booking and completed-trip checks, duplicate prevention, UI gating |
| FR2 profile budget | Budget existed only per trip | Added `User.budgetPreference` with API validation and profile UI; new trips pre-fill from it |
| FR4 booking→itinerary | Bookings only created an itinerary item when a trip was supplied; no idempotency guard | Booking attachment is now idempotent and status updates/cancellations stay in sync |

---

## 4. Known limitations and future work

| Item | Reason | Future work |
| --- | --- | --- |
| Email reminder delivery | No SMTP/provider configured; sending would require credentials and templates | Add a transactional email provider and template management |
| WhatsApp delivery | Optional Meta Business credentials and an approved template are required | Configure a Meta app, approved template and webhook for delivery receipts |
| Live traffic during the demonstration | No TomTom API key was available; OSRM is used and labelled | Add `TOMTOM_API_KEY` and repeat the departure-change test |
| Pull-request workflow | Branches were merged locally instead of through GitHub pull requests because the available GitHub CLI was unauthenticated | Open PRs retroactively only if the instructor requires PR-link evidence; the merge commits and contribution history are already on `main` |
| Automated accessibility audit | No axe/Lighthouse run was executed | Run Lighthouse and axe DevTools; record scores |
| Payments | Explicitly out of scope in the SRS | Integrate a payment provider only if the scope changes |
| Third-party booking sync | Skyscanner/Bookkaro/TicketWala expose no sync API | Keep manual logging unless a partner API becomes available |
| Separate worker for reminders | Scheduler runs inside the API process | Move to a queue/worker (e.g. BullMQ) for production scale |

---

## 5. Verification method

- Every finding above was checked against the actual source files before editing.
- The four feature branches were merged into `main`, the seed conflict was resolved, and the merged tree was used for final verification.
- The application was run locally with MongoDB 8.2.4, API on port 5000 and Vite 6 on port 5173.
- The acceptance test (`server/scripts/acceptance-test.mjs`) and the smoke test (`server/scripts/smoke-test.mjs`) were executed against the running API: 32/32 and 15/15.
- Screenshots in `docs/submission/screenshots/` were captured from the running merged application with headless Chrome at 1440×900, 390×844 and 768×1024; 62 UI captures produced 0 console errors.
- No test result, commit or contribution in this document is invented.
