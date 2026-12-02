# Riad Dar Banat

Website of the riad Dar Banat. This is the project structure: the design system and logo are ready, the pages are empty shells to build on.

## Start

1. `npm install`
2. Copy `.env.example` to `.env` (the public site runs without any value, with no rooms; the admin needs `NEXTAUTH_SECRET` and a database)
3. `npm run dev`, then open http://localhost:3000/fr

With a database: fill `DATABASE_URL` (pooled) and `DIRECT_URL` (direct), then `npm run db:push`. Create an admin with `npm run admin:create`. With R2: `npm run r2:brand` uploads the logo files, then set `NEXT_PUBLIC_R2_URL`.

Before every push: `npm run typecheck`, `npm run lint`, `npm run build`.

## Stack

Next.js 15 (App Router), TypeScript, Tailwind CSS 4, next-intl, Prisma 6 on Neon, NextAuth 4, Cloudflare R2, hosted on Vercel.

## Structure

| Path | What |
| --- | --- |
| `design-system/project/README.md` | Brand and design rules. **Read first.** |
| `design-system/tokens.css` | Colours, type, motion as CSS variables and Tailwind theme |
| `design-system/project/components` | Component styles (`bundle.css`), previews and usage |
| `brand/` | Logo in all formats, social images, patterns |
| `public/` | Favicons, app icons and web manifest only |
| `src/app/[locale]` | Public pages: home, rooms, room, riad, contact, book |
| `src/app/admin` | Admin: login and protected area |
| `src/components` | `site` (public) and `admin` |
| `src/i18n`, `src/messages` | Languages and texts (fr, en) |
| `src/lib` | Database, cached rooms, R2, auth |
| `prisma/schema.prisma` | Data model: rooms, translations, admin users |
| `scripts` | R2 upload, admin creation, local logo copy |

## Rules (free plans)

- Public pages stay static or ISR (`revalidate` 86400). In the `next build` table a public page must never show `ƒ` (the 404 catch-all `[...rest]` is the one exception).
- Read shared data through a cached loader like `src/lib/rooms.ts`; after an admin save call `revalidateTag`.
- No uncached query in a layout. Query availability only once the guest has submitted dates.
- Files live in R2 and are named by key with `mediaUrl()`. Never in the database or in `public/`.
- SVG logos use `unoptimized`; photos are WebP, at most 1920px, with `sizes`.
- Call `requireUser()` first in every admin page, action and route.
- Emails and third-party calls run in `after()`.
- Colours come from tokens. Use `data-theme="dark"` for a green section.
- All visible text goes in `src/messages`, in every language.

## To build

1. Home: hero opening from the arch, booking bar, sections
2. Rooms: list layout, room page with gallery
3. The riad: the pinned descent
4. Contact page and form
5. Booking flow
6. Admin: rooms, photos, bookings, content
7. SEO: page descriptions, hreflang, structured data

## Open decisions

- Final list of languages (fr and en are an assumption)
- Booking: request, instant booking or external link; payment
- Channel manager (Beds24 or none)
- Room names, prices, photos, address, contacts, domain
