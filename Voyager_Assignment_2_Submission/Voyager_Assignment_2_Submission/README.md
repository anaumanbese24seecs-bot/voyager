# Voyager — CS344 Assignment 2 Submission

**Course:** CS344 Web Engineering  
**Assignment:** Assignment 2 — Website Design and Prototyping  
**Team:** Amina Nauman (505389) · Mahnoor Amjad (503202) · Rabia Ashfaq (501656, Team Lead)  
**Date:** 15 November 2026

## Contents

| Item | Description |
|------|-------------|
| `Voyager_Assignment_2_Report.pdf` | 3-page design report: recap and refinements, colour/font justification, wireframe and prototype screenshots, tools, and group contributions. |
| `wireframes/` | Four low-fidelity SVG wireframes plus PNG renders in `wireframes/png/`. |
| `prototype/` | React 18 + Vite 5 clickable prototype (source). |
| `inspiration/` | The two visual reference images used for the vintage coastal direction. |
| `screenshots/` | Prototype screenshots at 1440px, 1280px, 768px, and 390px. |
| `design/` | Design system and design documentation. |

## Run the prototype

```bash
cd prototype
npm install
npm run dev
```

Open **http://localhost:5173/**.

The four routes are:

- `/` — Home
- `/resort-spa` — Resort & Spa
- `/itinerary` — Itinerary Dashboard
- `/contact` — Contact

To create a production build:

```bash
npm run build
npm run preview
```

## View the wireframes

Open any SVG directly in a browser:

- `wireframes/home-wireframe.svg`
- `wireframes/resort-spa-wireframe.svg`
- `wireframes/itinerary-dashboard-wireframe.svg`
- `wireframes/contact-wireframe.svg`

PNG renders are in `wireframes/png/`.

## Scope

The submission covers four pages — **Home**, **Resort & Spa**, **Itinerary**, and **Contact** — using mock data only. It does not include real payments, external booking APIs, authentication, a backend database, or live maps/weather/traffic integration. The prototype demonstrates:

- Browsing and filtering wellness services.
- Adding a service to the trip with a confirmation toast.
- Adding, removing, and adjusting itinerary items and the budget bar.
- Client-side contact-form validation and a success state.
- Responsive layouts at 1440, 1280, 768, and 390px, including a mobile navigation dropdown.

## Design references

- **the late checkout** — travel-journal typography, cream paper, tomato-red wordmark, editorial itinerary cards.
- **CASA COCO** — warm paper, mustard/maroon blocks, serif display type, repeating marquee strip.
- **Voyager Visual Design and Animation Guide** — course-provided palette, typography, and motion guidance.
