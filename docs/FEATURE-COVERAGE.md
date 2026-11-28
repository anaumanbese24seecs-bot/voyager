# Voyager — Feature Coverage

This document maps the Assignment 1 functional and non-functional requirements and the Assignment 2 design intent to the implemented MERN application. It also records deliberate, disclosed limitations.

Legend: **Complete** — working end to end with real persistence or a documented external integration. **Implemented with disclosed limitation** — functional, with an honest fallback where an external dependency is unavailable.

---

## 1. Functional requirements

| ID | Requirement | Status | Implementation evidence |
| --- | --- | --- | --- |
| FR1 | Guests browse home, resort, spa, activity and destination pages and galleries without an account | Complete | Public routes in `client/src/App.jsx`; public catalogue endpoints under `/api`; hero, galleries, cards and Guides pages |
| FR2 | Register, log in/out and edit profile (preferences, budget, contact numbers, alert channels); account required for itineraries | Complete | `/auth/register`, `/auth/login`, `/auth/me`, `/auth/password`; `AuthContext`; `ProtectedRoute`; Profile page with account, travel preferences and reminder settings |
| FR3 | Create a trip (destination, dates, accommodation, budget) and view it as a timeline/calendar dashboard | Complete | `Trip`, `ItineraryItem`; `/trips` CRUD; `TripDashboard` grouped timeline, weather, budget and ICS export |
| FR4 | Request/book resort services (spa, activities, stays); bookings recorded and automatically added to the itinerary; no payment | Complete | `BookingDialog`, `ResortBookingDialog`; `bookingController` checks availability and capacity, creates bookings and linked itinerary items; no payment code paths |
| FR5 | Redirect to external sites and log those bookings manually | Complete | Bookings page external form and provider list; `type: "external"` bookings; no false sync claims in the UI |
| FR6 | Discover restaurants/places near accommodation on a map; filter by budget, cuisine, halal, distance, rating; add to itinerary | Complete | `ExploreNearby`; `/places/nearby` via OpenStreetMap Overpass/Nominatim; Leaflet map; filters, save place, add to trip; labelled demo fallback |
| FR7 | Set a trip budget, see spending against it, filter/sort by budget | Complete | `budgetService` totals and category breakdown; trip dashboard budget section; price and budget filters across catalogues and nearby places |
| FR8 | Reminders by in-app/phone, calendar event and WhatsApp; users choose channels | Implemented with disclosed limitation | `Notification` channel records; in-app centre; ICS downloads; profile alert-channel switches. WhatsApp records `pending` when credentials are configured and `skipped` otherwise; email is explicitly `skipped` because no mail provider is configured |
| FR9 | Time-sensitive reminders recalculate departure time using live traffic and weather and notify on change | Implemented with disclosed limitation | `departureAdvice` combines OSRM route duration with an Open-Meteo precipitation buffer and writes a departure reminder. OSRM does not expose live congestion, and the notification says the result is an estimate, not live traffic |
| FR10 | Rate and review completed services and trips | Complete | `Review` model, `/reviews` CRUD, `ReviewSection`, rating recalculation on create/update/delete, admin moderation |
| FR11 | Admins add/edit/remove services, slots, prices and content, and view bookings and ratings | Complete | `/admin` dashboard; generic CRUD for destinations, resorts, spa services, activities, places and guides; booking status management; review moderation; statistics |
| FR12 | Users edit/cancel itinerary items and receive confirmation of the change | Complete | Trip dashboard item edit/cancel/remove; linked booking cancellation; toast and notification confirmation |

---

## 2. Non-functional requirements

### 2.1 Performance

| Requirement | Implementation |
| --- | --- |
| Pages within 3 seconds on broadband/4G | Vite production build, local optimised imagery, map tiles loaded on demand, 30-second API timeout with abortable loaders and bounded queries |
| Search/filter results within 2 seconds | Server-side filtering with indexed fields and pagination; debounced nearby search |
| Reminders within one minute of schedule | Notifications are reconciled on trip, booking and notification-sync operations; no long-running worker is required for the demo |
| 100 concurrent users | Stateless JWT API, MongoDB indexes, pagination and bounded queries; no per-user in-memory state |

### 2.2 Usability

| Requirement | Implementation |
| --- | --- |
| Responsive mobile/tablet/desktop | Prototype breakpoints retained; verified at 1440 px and 390 px |
| Consistent elegant visual language | Original `index.css` preserved; new components use the same tokens and class vocabulary; additions isolated in `extension.css` |
| First-time itinerary creation without instructions | Trip form uses labelled fields, sensible defaults and inline validation |
| Reduced motion | Prototype `prefers-reduced-motion` rules retained |
| Accessible contrast, readable sizes, keyboard navigation, alt text | Semantic landmarks, labelled controls, focus styles, `Img` component with alt text, status text in addition to colour |

### 2.3 Security

| Requirement | Implementation |
| --- | --- |
| Passwords hashed | bcryptjs with per-user salt; hash excluded from API responses |
| HTTPS in production | Documented deployment requirement; no insecure transport assumptions in code |
| Sessions secured and expiring | Signed JWT with configurable expiry; 401 interceptor clears stale sessions |
| Role-based access | `protect` and `adminOnly` middleware; ownership checks on trips, bookings, notifications and saved places |
| Users see only their own itineraries | Every trip/booking/notification query is scoped to `req.user._id` |
| Minimal personal data, validated input, XSS/injection prevention | Mongoose schema validation, `express-validator`, escaping on output, helmet, body-size limits, rate limiting |
| API keys server-side | All external calls occur in server services; the client never receives provider credentials |

### 2.4 Reliability

| Requirement | Implementation |
| --- | --- |
| External API failure keeps the site working | Timeouts, cooldowns and labelled fallbacks for Overpass, Nominatim, OSRM and Open-Meteo; explicit "unavailable" states instead of crashes |
| External data honestly represented | Demo place records and estimated departure times are labelled in both UI and API metadata |

---

## 3. Sitemap coverage

| Section | Required pages | Implemented route(s) |
| --- | --- | --- |
| Public | Home, About, Resort & Stay, Spa & Wellness, Activities, Destination Guides, Contact | `/`, `/about`, `/resorts`, `/resort-spa`, `/spa`, `/activities`, `/destinations`, `/guides`, `/contact`; plus `/privacy`, `/terms` |
| Account | Sign up, Log in, Profile & Preferences | `/register`, `/login`, `/profile` |
| Planner | My Trips, Itinerary Dashboard, Explore Nearby, Budget Tracker, Booking Details & External Booking Log, Alerts Settings, Rate Your Trip | `/trips`, `/trips/:id`, `/itinerary`, `/nearby`, `/bookings`, `/notifications`, review forms on detail pages and the trip dashboard |
| Admin | Admin Dashboard, Manage Services & Slots, Manage Content, Bookings & Ratings | `/admin` with Overview, Destinations, Resorts, Spa services, Activities, Places, Guides, Bookings, Users, Reviews and Messages tabs |

The navigation flow is preserved: Home → browse services → sign up → create trip → explore nearby/book services → itinerary dashboard → reminders → rate the trip.

---

## 4. Data model coverage

| Model | Purpose |
| --- | --- |
| `User` | Account, role, contact details, travel preferences, alert channels, saved places |
| `Destination` | Editorial destination content, coordinates, imagery, tags, ratings |
| `Resort` | Stays, amenities, room inventory, pricing, check-in/out times, availability |
| `SpaService` | Treatments, duration, price, capacity, opening days, blackout dates |
| `Activity` | Bookable experiences with schedules, pricing and capacity |
| `Place` | Restaurants, cafés, attractions, parks and walks, including demonstration records |
| `Trip` | Destination, dates, accommodation, budget, notes, ownership |
| `ItineraryItem` | Timeline entry linked to a trip, optional booking and expense category |
| `Booking` | Spa/activity/resort/external reservations with status and reference number |
| `Review` | Polymorphic rating and review for supported targets |
| `Notification` | Reminder, update or system message with per-channel delivery records |
| `Guide` | Editorial destination guides |
| `ContactMessage` | Public enquiries with admin workflow status |

---

## 5. Assignment 2 design preservation

- The original prototype stylesheet is unchanged and loaded first; `client/src/extension.css` contains only additive styles for the new screens.
- Existing fonts (Playfair Display, DM Serif Display, Inter, Caveat), colour variables, spacing, card patterns, image treatment, reveal animations, navigation and footer are reused.
- Primary navigation keeps Home, Discover, Resort & Spa, Itinerary and Contact, plus the account/admin menu.
- All 25 prototype/catalogue images were localised to `client/public/images/` so the design does not depend on remote asset availability.
- New screens (trip dashboard, bookings, notifications, profile, nearby, admin) use the same editorial vocabulary: kickers, serif headings, restrained buttons, warm surfaces and generous whitespace.
- Additions are limited to areas the assignment requires: authentication, planner, reminders, reviews, map discovery and administration.

---

## 6. Deliberate scope boundaries

| Boundary | Reason |
| --- | --- |
| No payment processing | Explicitly out of scope in the SRS |
| No third-party booking sync | Skyscanner, Bookkaro and TicketWala offer no public sync API; bookings are logged manually and never presented as synchronised |
| No email delivery provider | Email is recorded as a `skipped` channel rather than faking delivery; a provider can be added later behind the same notification service |
| WhatsApp requires Meta credentials and an approved template | The integration path and channel state are implemented; outbound template sending depends on deployment credentials |
| Traffic is routed, not live | OSRM provides road-network durations; the UI and notifications state that this is an estimate |
| Demonstration places during outages | Keeps discovery usable offline; every demo record is visibly labelled and carries fictional-data disclaimers |
| No AI or LLM features | Required by the project constraints; recommendations use explicit filters, budgets and ratings |
