# Voyager Design System

## Purpose

This document defines the visual language for **Voyager**, a wellness travel website for solo travelers. It is the single reference for the colour palette, typography, layout, components, motion, and responsive behaviour used across the four wireframes and the React prototype.

The design direction is a **vintage coastal travel journal**: sun-faded paper, tomato-red ink, golden-mustard accents, editorial serif headlines, and small handwritten annotations. It should feel like a beautifully printed postcard or a traveler's notebook — warm and nostalgic, but still clear and usable.

## Design Tone

**Warm · Nostalgic · Editorial · Calm · Tactile**

- A travel journal rather than a clinical booking engine.
- Generous imagery, warm paper backgrounds, and high-contrast serif display type.
- Restrained, purposeful motion (fade-up reveals, a slow marquee, floating coastal objects).
- Clear hierarchy and readable UI text so the aesthetic never gets in the way of planning.

## Colour Palette

| Role | Hex | Usage |
|------|-----|-------|
| Cream | `#F4EBDD` | Page background, form field backgrounds |
| Warm Paper | `#E9DCC7` | Alternating section backgrounds, subtle panels |
| Tomato Red | `#D94B3F` | Primary buttons, active navigation, links, kickers, timeline markers |
| Golden Mustard | `#D5A72E` | Sign-up / Log In button, CTA accents, trip dates, alert button |
| Deep Espresso | `#342820` | Headings, body text, footer background |
| Olive Green | `#777C53` | Confirmed states, secondary accents, floating labels |
| Mediterranean Blue | `#557E92` | Decorative labels, secondary accents |
| Soft Seafoam | `#A9BDAA` | Quiet chips and supporting accents |
| White | `#FFFFFF` | Cards, navbar pills |

### Colour Justification

- **Tomato Red (`#D94B3F`)** is the primary action colour. It is warm, confident, and recalls vintage travel posters. It gives buttons, active navigation, and kickers a clear, unmistakable affordance.
- **Golden Mustard (`#D5A72E`)** is the secondary accent. It adds sunlight and warmth without competing with the red, and is used for the sign-up CTA, trip dates, and alert settings.
- **Deep Espresso (`#342820`)** replaces pure black. It keeps long-form text highly readable while feeling softer and more like printed ink.
- **Cream (`#F4EBDD`) and Warm Paper (`#E9DCC7`)** create the paper base. They reduce glare compared with stark white and let the editorial imagery sit naturally on the page.
- **Olive (`#777C53`), Mediterranean Blue (`#557E92`), and Soft Seafoam (`#A9BDAA`)** echo sea, foliage, and shell. They are supporting accents only — the site deliberately avoids becoming a generic "wellness green" interface.

### Palette Ratio

- 60% cream / warm paper (backgrounds)
- 25% espresso (text and footer)
- 10% tomato red (actions and highlights)
- 5% mustard, olive, blue, seafoam (accents)

## Typography

| Use | Font | Style | Reason |
|-----|------|-------|--------|
| Hero and section headings | **Playfair Display** | Serif, 700, italic for the hero | High-contrast editorial serif that carries the travel-journal mood |
| Kickers / eyebrows | **DM Serif Display** | Serif, uppercase, letter-spaced | A distinctive display serif for small labels and italic accents |
| Body, navigation, buttons, forms | **Inter** | Sans-serif, 400–600 | Neutral, highly legible UI face at every size |
| Dates, times, handwritten notes | **Caveat** | Handwriting, 400–600 | A personal notebook annotation, used sparingly |

All four fonts are free on Google Fonts. The prototype loads them in `prototype/index.html`.

### Type Scale (desktop → mobile)

| Element | Desktop | Mobile |
|---------|---------|--------|
| Hero H1 | 4rem / 1.05 line-height | 2.75rem |
| Section H2 | 2.5rem | 2rem |
| Page H1 | 2.75rem | 2rem |
| Card H3 | 1.35–1.5rem | 1.25rem |
| Body | 1rem (1.7 line-height) | 1rem |
| Small / captions | 0.8–0.875rem | 0.8rem |
| Kicker | 0.875rem, 2px tracking | 0.8rem |

## Layout & Spacing

| Token | Value |
|-------|-------|
| Maximum content width | `1200px` |
| Container padding | `2rem` desktop, `1rem` at ≤600px |
| Header height | `72px` |
| Footer height | `64px` |
| Base border radius | `6px` |
| Pill radius | `50px` |
| Spacing scale | `0.5 / 1 / 1.5 / 2 / 3 / 4rem` |
| Card shadow | `0 2px 8px rgba(52,40,32,.08)` |
| Hover shadow | `0 6px 16px rgba(52,40,32,.10)` |

The wireframes are drawn on a **1440px canvas with a 1320px content band** for legibility. The coded prototype uses a **1200px max-width container**; this difference is intentional so the low-fidelity SVGs remain readable when printed. The full-bleed hero uses horizontal padding that matches the container offset, so the hero copy aligns with the navbar and the rest of the page.

## Components

### Navigation

- Cream sticky header, 72px tall, 1px espresso rule.
- Logo: `VOYAGER` in Playfair Display italic, tomato red.
- Four links as white pill buttons: **Home**, **Resort & Spa**, **Itinerary**, **Contact**.
- Active link: tomato-red pill with cream text.
- **Sign Up / Log In** pill in golden mustard.
- At ≤900px the links collapse into a hamburger toggle that opens a full-width dropdown.

### Buttons

| Variant | Style |
|---------|-------|
| Primary | Tomato-red fill, cream text, pill/6px radius, hover lift |
| Outline | Transparent fill, 2px tomato border, tomato text |
| Accent | Golden-mustard fill, espresso text |
| Text | No background, tomato text, arrow suffix |

### Cards

- White surface, 1px warm-neutral border, 6px radius, soft shadow.
- Image sits at the top (or left for experience cards) and uses `object-fit: cover`.
- Content padding follows the spacing scale; hover lifts the card 2–4px and gently zooms the image.

### Chips & Status

- Confirmed: olive-tinted background, olive text.
- Pending: mustard-tinted background, amber text.
- Tags/kickers: tomato red, uppercase, letter-spaced.

### Forms

- Warm-paper input backgrounds with a 1px neutral border and 6px radius.
- Inter labels, 600 weight.
- Focus ring uses tomato red; inline validation messages are tomato red.
- Success state replaces the form with a confirmation panel.

### Toast / Confirmation

- Warm mustard-tinted strip with a mustard border and espresso text.
- Used after Add to Trip and itinerary changes; auto-dismisses after 3 seconds.

## Motion & Animation

| Pattern | Behaviour |
|---------|-----------|
| Scroll reveal | Sections fade up 20–30px and become visible via `IntersectionObserver` |
| Hero entrance | Kicker, heading, paragraph, and buttons fade up in a short stagger |
| Marquee | A slow horizontal strip of travel phrases; pauses on hover |
| Floating objects | SUN / POST / SHELL / SURF labels drift gently; hidden below 900px |
| Hover | Cards lift, buttons lift, links shift 2–4px |
| Reduced motion | `prefers-reduced-motion: reduce` disables animations and transitions |

Motion should feel like turning a page or drifting on water — slow, organic, and never distracting.

## Responsive Behaviour

| Breakpoint | Changes |
|------------|---------|
| >900px | Three-column service grid, two-column experience grid, three-column dashboard |
| ≤900px | Floating objects hidden; value/destination grids → 2 columns; services → 2 columns; dashboard → 1 column; contact → 1 column; nav links collapse |
| ≤600px | All card grids → 1 column; hero H1 → 2.75rem; container padding → 1rem; hero buttons stack |

Screenshots are captured at **1440px, 1280px, 768px, and 390px** to verify these states.

## Accessibility

- Espresso text on cream/paper exceeds normal-text contrast requirements.
- Tomato red is used for large/bold text and actions; body copy remains espresso.
- Every image has descriptive `alt` text; failed images fall back to a labelled beige placeholder.
- Buttons and links have visible focus states and generous tap targets.
- Animations respect `prefers-reduced-motion`.
- Form errors are announced inline next to the relevant field.

## Pages Included

1. **Home** — hero, marquee, featured moments, destinations, experiences, closing CTA.
2. **Resort & Spa** — service browsing with category filter and Add to Trip.
3. **Itinerary** — trip cover, overview, budget tracker, smart reminders, timeline.
4. **Contact** — validated enquiry form, contact details, resort map.

## Navigation

A consistent header and footer appear on all four pages.

- **Header:** VOYAGER logo (left) · Home · Resort & Spa · Itinerary · Contact (centre) · Sign Up / Log In (right).
- **Footer:** copyright line · Privacy · Terms · Contact.

The flow is: **Home → Resort & Spa → Add to Trip → Itinerary → Contact**.

## Imagery

- Destination photography: Unsplash, used as mock editorial imagery.
- Local images: `sunriseyogasession.jpg` and `aromatherapymassage.jpg` for the wellness cards.
- Contact page: a resort-location map image.
- Every external image uses an `onError` fallback to a beige "Image unavailable" SVG so a failed request never leaves a broken icon.

## Tools

- React 18 + Vite 5 + React Router 6
- Custom CSS (custom properties, Grid, Flexbox, keyframes, media queries)
- Hand-authored SVG wireframes
- Google Fonts
- Chrome headless + Puppeteer for screenshots
- Markdown for design documentation
