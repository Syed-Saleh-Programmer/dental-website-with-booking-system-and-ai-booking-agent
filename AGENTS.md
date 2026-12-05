<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md - Dr. Cristiana Ferrari Dental Website

## Project Overview

Website for Dr. Cristiana Ferrari, DDS - Culver City Family Dental Center. A professional, optimized cosmetic dental practice website replacing legacy 2010 architecture.

Read the [clinic plan](docs/clinic-booking-plan.md), [implementation design](docs/clinic-implementation-design.md), and [progress log](docs/progress.md) before booking platform work. Follow the [agent guidance](docs/AGENTS.md) to record changes and verification.

## Tech Stack

- **Framework:** Next.js 16.3.3 (App Router, Turbopack)
- **Styling:** Tailwind CSS v4
- **Language:** TypeScript
- **Deployment:** Vercel (recommended for Next.js)

## Development Commands

```bash
# Development
npm run dev          # Start the Next.js dev server

# Build and checks
npm run build        # Production build
npm run start        # Start production server
npm run lint         # Check the source with ESLint
```

## Project Structure

```
/
├── src/
│   ├── app/             # Next.js App Router pages
│   │   ├── about/       # About Dr. Ferrari
│   │   ├── contact/     # Contact form & info
│   │   ├── services/    # Service pages
│   │   │   ├── cosmetic/
│   │   │   ├── general/
│   │   │   ├── technology/
│   │   │   └── tmj/
│   │   └── testimonials/ # Patient reviews
│   ├── components/      # React components
│   │   ├── layout/      # Header, Footer, Layout
│   │   └── sections/    # Homepage sections (Hero, About, Services, etc.)
│   └── lib/             # Utilities
└── public/              # Static assets
```

## Key Conventions

- **Components:** Functional components with TypeScript
- **Styling:** Tailwind CSS v4 with CSS custom properties for design tokens
- **Content:** Currently defined in route and component files. See the [implementation design](docs/clinic-implementation-design.md) for the Sanity migration.
- **Images:** Optimized with Next.js `Image` component, WebP format
- **Performance:** Static generation for all pages

## Design System

### Color Palette
- **Sage (Primary):** `var(--sage-*)` - Sophisticated, calming green tones
- **Cream (Background):** `var(--cream-*)` - Warm, inviting backgrounds
- **Forest (Text):** `var(--forest-*)` - Deep, readable text colors
- **Gold (Accent):** `var(--gold-*)` - Subtle luxury accents
- **Warm (Neutrals):** `var(--warm-*)` - Supporting neutral tones

### Typography
- **Headings:** DM Serif Display (elegant serif)
- **Body:** DM Sans (clean, modern sans-serif)

### Design Principles
- Sophisticated, calm aesthetic (not generic AI template)
- Generous whitespace and breathing room
- Subtle decorative elements (circles, lines)
- Rounded corners (2xl, full) for softness
- Muted color palette for professionalism
- Elegant typography hierarchy

## Client Details

- **Practice:** Culver City Family Dental Center
- **Location:** 5859 Uplander Way, Culver City, CA 90230
- **Phone:** (310) 642-5999
- **Languages:** English, Spanish, Portuguese
- **Key Staff:** Dr. Ferrari, Lejon (Practice Manager)

## Pages Created

1. **Homepage** (`/`) - Hero, About, Services, Testimonials, Contact
2. **Services** (`/services`) - Overview of all services
3. **Cosmetic Dentistry** (`/services/cosmetic`) - Invisalign, veneers, whitening
4. **General Dentistry** (`/services/general`) - Cleanings, fillings, x-rays
5. **TMJ Treatment** (`/services/tmj`) - BOTOX therapy, night guards
6. **Technology** (`/services/technology`) - VELscope, digital x-rays
7. **About** (`/about`) - Dr. Ferrari's background and credentials
8. **Testimonials** (`/testimonials`) - Patient reviews and ratings
9. **Contact** (`/contact`) - Appointment form and contact info

## Environment Variables

```env
# Site Configuration
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_NAME=Culver City Family Dental Center
```

## Notes

- Use `npm run build` for the production build.
- All pages are statically generated for optimal performance
- Design uses CSS custom properties for easy theming
- Responsive design with mobile-first approach
