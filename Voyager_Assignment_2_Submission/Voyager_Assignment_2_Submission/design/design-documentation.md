# Voyager — Design Documentation

**CS344 Web Engineering · Assignment 2: Website Design and Prototyping**

| Member | CMS ID | Assignment 1 role |
|--------|--------|-------------------|
| Amina Nauman | 505389 | AI & APIs |
| Mahnoor Amjad | 503202 | Backend |
| Rabia Ashfaq (Team Lead) | 501656 | Design & Frontend |

---

## 1. Project Recap & Refinements

### 1.1 The concept

Voyager is an immersive web platform where solo travelers discover, book, and organize an entire wellness trip — spa treatments, activities, dining, and travel — in one place. It is built around a fictional resort and travel company and designed as a luxury editorial experience rather than a booking form.

Planning a wellness trip today means juggling six or more tabs: flight and bus sites, ticketing sites, resort pages, maps, a notes app, and a calendar. Nothing connects them, and nothing warns the traveler when traffic or weather will disrupt the plan. Voyager's value is a single personalized itinerary, budget-aware recommendations, and traffic/weather-aware reminders, presented through a warm, story-driven interface.

### 1.2 What changed for Assignment 2

Assignment 2 turns the proposal into a tangible design. The concept was refined in four ways:

1. **Scope narrowed to a clickable front-end prototype.** The four core pages are **Home**, **Resort & Spa**, **Itinerary**, and **Contact**. Authentication and Smart Reminders appear as interface placeholders; payments, admin tools, external booking APIs, and live reminder delivery are out of scope for this prototype. All content is mock data.
2. **Visual direction sharpened.** The earlier generic premium-green palette was replaced with a **vintage coastal travel-journal** identity: cream paper, tomato red, golden mustard, espresso ink, olive, Mediterranean blue, and soft seafoam. This is warmer, more distinctive, and better suited to a solo wellness journey.
3. **Navigation simplified.** The public site now has four clear destinations instead of a large multi-section sitemap, so the prototype can demonstrate a complete flow: **Home → Resort & Spa → Add to Trip → Itinerary → Contact**.
4. **Interaction focus.** The prototype prioritizes the actions a reviewer can actually test: browse and filter services, add a service to the trip, adjust the itinerary and budget, and submit a validated contact form.

### 1.3 Out of scope (unchanged from Assignment 1)

Online payments, native mobile apps, a paid premium tier, real authentication, a backend database, and live maps/weather/traffic/WhatsApp integrations. No claim is made that these are implemented.

---

## 2. Design Identity

The full system is documented in `design/design-system.md`. The key decisions are summarised below.

### 2.1 Colour palette

| Role | Hex | Usage |
|------|-----|-------|
| Cream | `#F4EBDD` | Page background, form fields |
| Warm Paper | `#E9DCC7` | Alternating sections, panels |
| Tomato Red | `#D94B3F` | Primary buttons, active nav, links, kickers |
| Golden Mustard | `#D5A72E` | Sign-up CTA, trip dates, alert button |
| Deep Espresso | `#342820` | Headings, body text, footer |
| Olive Green | `#777C53` | Confirmed states, secondary accents |
| Mediterranean Blue | `#557E92` | Decorative labels |
| Soft Seafoam | `#A9BDAA` | Quiet chips and accents |
| White | `#FFFFFF` | Cards and nav pills |

**Justification.** Tomato red gives actions a confident, vintage-poster energy; mustard adds sunlight without competing; espresso keeps long-form text readable and feels like printed ink; cream and warm paper create the travel-journal base. Olive, blue, and seafoam echo sea and foliage as supporting accents only.

### 2.2 Typography

| Use | Font | Reason |
|-----|------|--------|
| Hero and section headings | Playfair Display | High-contrast editorial serif; carries the journal mood |
| Kickers / eyebrows | DM Serif Display | Distinctive display serif for small uppercase labels |
| Body, nav, buttons, forms | Inter | Neutral, highly legible UI face |
| Dates, times, notes | Caveat | Personal handwritten annotation, used sparingly |

All fonts are free on Google Fonts and are loaded in `prototype/index.html`.

### 2.3 Tone

**Warm, nostalgic, editorial, and calm** — a vintage postcard rather than a clinical booking engine. Motion is gentle and purposeful: fade-up reveals, a slow marquee, floating coastal labels, and soft hover lifts. Reduced-motion preferences are respected.

---

## 3. Wireframes

Four low-fidelity SVG wireframes were produced on a 1440px canvas. They show layout structure, content sections, navigation, and interaction points without final imagery. The SVGs are in `wireframes/`; rendered PNGs are in `wireframes/png/`.

### 3.1 Home — `home-wireframe.svg`

- **Purpose:** introduce Voyager and lead the visitor into services and trip planning.
- **Layout:** cream pill navbar; red marquee strip; full-bleed hero with kicker, italic headline, and two CTAs; three-card **Featured Moments** grid (image + tag + title, no descriptions); three destination cards; four experience cards; mustard closing CTA; espresso footer.
- **Navigation:** Home (active), Resort & Spa, Itinerary, Contact, Sign Up / Log In.

### 3.2 Resort & Spa — `resort-spa-wireframe.svg`

- **Purpose:** browse wellness services and add one to the trip.
- **Layout:** page header; Category filter + Clear Filters; three-column service grid with four mock services (image, category, title, duration/location, price, Add to Trip); confirmation toast.
- **Interactions:** filter the list, clear filters, add a service.

### 3.3 Itinerary — `itinerary-dashboard-wireframe.svg`

- **Purpose:** the personalized trip dashboard.
- **Layout:** page header; trip cover with dates and title; three-column dashboard row (Trip Overview, Budget Tracker, Add Activity + Smart Reminders); confirmation toast; vertical Trip Timeline with time, title, day/date, status chip, and Edit/Cancel actions.
- **Interactions:** add an activity, remove an item, edit/cancel, budget progress.

### 3.4 Contact — `contact-wireframe.svg`

- **Purpose:** let visitors ask a question or plan a trip.
- **Layout:** two-column layout — validated enquiry form (Full Name, Email, Phone/WhatsApp, Subject, Message, Send Message) beside a contact-information card with address, email, phone, and a resort map.
- **Interactions:** inline validation and a success state.

### 3.5 Wireframe design notes

- Image areas are neutral placeholders so structure, not photography, is being reviewed.
- Buttons and active states use the real palette so the intended hierarchy is visible.
- The navigation and footer are identical across all four pages.
- The wireframes are intentionally taller than a single screen where needed (Home 1440×2554, Resort 1440×1560, Itinerary 1440×1890, Contact 1440×1040) so every section is shown.

---

## 4. Prototype

### 4.1 Technology

- **React 18** + **Vite 5** single-page application.
- **React Router 6** (`BrowserRouter`) with four routes: `/`, `/resort-spa`, `/itinerary`, `/contact`.
- A single custom CSS design system (`src/index.css`) using custom properties, CSS Grid, Flexbox, keyframes, and media queries.
- Local mock data in `src/data/services.js`; no backend, authentication, payments, or external booking APIs.

### 4.2 Page behaviour

| Page | Implemented interactions |
|------|--------------------------|
| **Home** | Navigation to Resort & Spa and Contact; marquee; scroll reveals; floating labels; destination and experience cards |
| **Resort & Spa** | Category filter; Clear Filters; Add to Trip with a confirmation toast; responsive grid |
| **Itinerary** | Add Activity; remove an item; Edit/Cancel controls; live budget-used bar; trip overview; Smart Reminders card; confirmation toast |
| **Contact** | Required-field validation, email/phone checks, inline errors, success confirmation, contact details, map |

### 4.3 Navigation flow

```
Home
 ├─ Explore Services → Resort & Spa → Add to Trip → Itinerary
 ├─ Plan Your Trip → Contact
 └─ Navbar → Home / Resort & Spa / Itinerary / Contact
```

The navbar is present on every page and marks the active route with a tomato-red pill.

### 4.4 Responsive behaviour

- Three-column service grid and two-column experience grid on desktop.
- At ≤900px: grids collapse to two columns (or one for experiences), the dashboard becomes a single column, contact stacks, floating labels hide, and the nav collapses into a tappable full-width dropdown.
- At ≤600px: all card grids become one column, the hero headline reduces to 2.75rem, hero actions stack, and container padding reduces to 1rem.
- Verified at 1440px, 1280px, 768px, and 390px.

### 4.5 Mock data and imagery

- Services, prices, durations, and itinerary items are mock data.
- Destination photography uses Unsplash; the yoga and massage cards use local photographs (`sunriseyogasession.jpg`, `aromatherapymassage.jpg`).
- Every image has an `onError` fallback to a beige "Image unavailable" SVG so a failed request never breaks the layout.

---

## 5. Tools Used

| Tool | Use |
|------|-----|
| React 18, Vite 5, React Router 6 | Prototype implementation and routing |
| HTML5 / CSS3 | Layout, design tokens, animation, responsive rules |
| Hand-authored SVG | Four low-fidelity wireframes (no Figma/Balsamiq/Adobe XD) |
| Google Fonts | Playfair Display, DM Serif Display, Inter, Caveat |
| Unsplash + local photography | Mock editorial imagery |
| Chrome headless + Puppeteer | Desktop/tablet/mobile screenshots |
| Chrome print-to-PDF | This report |
| Markdown | Design system and documentation |
| Git / GitHub | Version control and peer review (Assignment 1 workflow) |

---

## 6. Group Contributions

The Assignment 1 delegation is the basis for the Assignment 2 split. Every member contributed to review and testing.

| Member | CMS ID | Assignment 2 contribution |
|--------|--------|---------------------------|
| **Rabia Ashfaq** (Team Lead) | 501656 | Visual identity and design system; all four SVG wireframes; Home, Resort & Spa, Itinerary, and Contact front-end; responsive CSS; motion and interaction polish |
| **Amina Nauman** | 505389 | Mock service and itinerary data; Resort & Spa filtering and Add to Trip flow; Contact form validation; prototype walkthrough and usability checks |
| **Mahnoor Amjad** | 503202 | Itinerary interactions and budget logic; documentation and report layout; screenshot capture; reference-board organisation; submission packaging and QA |

---

## 7. Deliverables Map

| Deliverable | Location |
|-------------|----------|
| PDF report (2–3 pages) | `Voyager_Assignment_2_Report.pdf` |
| Design system | `design/design-system.md` |
| Design documentation | `design/design-documentation.md` |
| Wireframes (SVG) | `wireframes/*.svg` |
| Wireframe screenshots | `wireframes/png/*.png` |
| Prototype screenshots | `screenshots/prototype/{desktop-1440,desktop-1280,tablet-768,mobile-390}/*.png` |
| Prototype source | `prototype/` (React + Vite) |
| Inspiration boards | `inspiration/the-late-checkout.jpeg`, `inspiration/casa-coco.jpeg` |

---

## 8. References & Inspiration

- **the late checkout** — travel-journal reference: oversized tomato-red serif wordmark, cream paper, editorial itinerary cards, handwritten annotation.
- **CASA COCO** — hospitality reference: warm paper, mustard/maroon blocks, serif display type, repeating marquee strip, coastal photography.
- **Voyager Visual Design and Animation Guide** (course-provided) — palette, typography, motion, and animation guidance.
- **Unsplash** — destination photography used as mock editorial imagery.
- Local photographs — sunrise yoga and aromatherapy massage.
