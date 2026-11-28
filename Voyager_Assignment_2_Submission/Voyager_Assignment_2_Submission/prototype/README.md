# Voyager Prototype

React 18 + Vite 5 + React Router 6 clickable prototype for the Voyager wellness travel concept.

## Run locally

```bash
npm install
npm run dev
```

Open **http://localhost:5173/**.

## Build

```bash
npm run build
npm run preview
```

## Pages

| Route | Page |
|-------|------|
| `/` | Home |
| `/resort-spa` | Resort & Spa |
| `/itinerary` | Itinerary Dashboard |
| `/contact` | Contact |

## Structure

- `src/App.jsx` — router and layout.
- `src/components/` — Navbar, Footer, shared cards.
- `src/pages/` — Home, ResortSpa, ItineraryDashboard, Contact.
- `src/data/services.js` — mock services and itinerary data.
- `src/index.css` — design tokens, layout, components, animation, responsive rules.
- `public/` and the project root — local photographs used by the prototype.

## Scope

Mock data only. No backend, authentication, payments, or external booking APIs. The prototype demonstrates service filtering, add-to-trip, itinerary/budget interactions, and contact-form validation.
