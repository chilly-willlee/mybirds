# Progress

## Current Status
**Phase**: Beta v0.1 — deployed to production at https://mybirds.app (alias: https://new-birds.vercel.app)

## What's Done

### Phase 1 — eBird API Integration Layer (complete)
1. Project scaffolding (Next.js, TypeScript, Vitest, deps)
2. eBird API types & Zod schemas (18 tests)
3. Low-level HTTP client with retry + timeout (10 tests)
4. Observation endpoints (11 tests)
5. Taxonomy, hotspot, region & checklist endpoints (10 tests)
6. Caching layer with TTL + LRU eviction (19 tests)
7. CSV life list parser — both eBird export formats supported (16 tests)
8. Life list matcher by scientific name (8 tests)
9. API routes: `/api/birds/nearby`, `/api/birds/notable`, `/api/lifelist/upload` (7 tests)

### Phase 2 — Working App (complete)
- **Database**: Neon PostgreSQL + Drizzle ORM; schema for users, life list entries, imports
- **Auth**: Auth.js v5 with Resend magic link email
- **Scoring engine**: 4-signal weighted scoring (Lifer 1000, Notable 500, Documentation 150, Recency 150)
- **UI components**: Button, Card, Tag, Tabs
- **Navigation**: Mobile header (logo + sign in/out) and bottom bar + desktop top nav
- **Auth UI**: Sign-in page (magic link), sign-out
- **Settings page**: Location (geolocation / ZIP / manual lat-lng), radius slider
- **Landing page**: Birds for You with controls (sort, days, single-observer filter), pagination (20/page)
- **Life List page**: Tab A (My Life List — search/sort/date toggle), Tab B (Birds for You — same controls as landing)
- **Bird cards**: One species photo (own or iNaturalist example), link to real sighting photos on eBird, multi-checklist links, reason tags
- **Geocode API**: ZIP → lat/lng, and lat/lng → ZIP (reverse), via Nominatim (`/api/geocode`)
- **Photos API**: One photo per species, own photo first, then iNaturalist (`/api/birds/photos`)
- **Scored birds API**: Merges recent + notable obs, scores, returns sorted results (`/api/birds/scored`)
- **Per-species API**: Recent sightings detail with checklist list + photo counts (`/api/birds/species/[speciesCode]`)

### Beta v0.1 Polish (complete)
- **Two-CSV Life List upload**: "Upload CSV: [First Seen] [Last Seen]" — two distinct buttons; each uploads to the correct DB columns.
- **Date mode toggle**: `[First Seen | Last Seen]` segmented control; greyed + tooltip when type not uploaded. Fallback to available date if selected mode has no data.
- **Life List filtering**: Non-species entries (slash, spuh, hybrid) excluded at parse time.
- **observationCount semantics**: Life List CSV = 0 (unknown); My Data CSV = checklist row count. "Seen N times" hidden when count is 0.
- **Relative timestamps**: "Just now" (< 1h), "X hours ago" (< 24h), "Yesterday", "X days ago", or short date.
- **Hover underlines**: All text links underline on hover.
- **Logo mark hidden**: Nav wordmark only. (Superseded Dec 2026: warbler logo now shown in nav.)

**Total: 120 tests, all passing. Build succeeds.**

### Post-Beta Polish (complete)
- **Rebranding**: App name "New Birds" → **"My Birds"**; domain mybirds.app; "Birds for You" → "Birds for Me"; "I've seen" on bird cards; page title updated.
- **Birds Nearby layout** (renamed from "Birds for Me", Dec 2026; caption removed): Header shown for all users (logged-out + in). CTA card ("Discover your next lifer") moved to below species list.
- **Life List — logged-out**: Shows "Discover your next lifer" CTA instead of redirecting to sign-in.
- **Life List — import status**: Condensed to a single line: `First-seen list uploaded on [date] · Last-seen uploaded on [date]`.
- **Life List — upload buttons**: Per-button loading state (only the pressed button shows spinner).
- **Life List — download link**: Renamed to "Download CSV from eBird ↗".
- **Life List — photos removed**: "Show photos" toggle removed from species cards.
- **Domain**: mybirds.app and www.mybirds.app live on Vercel (Porkbun DNS: ALIAS + CNAME www → cname.vercel-dns.com); `AUTH_URL` and `AUTH_EMAIL_FROM` (`My Birds <noreply@mybirds.app>`) set in production. Resend domain verified.
- **App icon** (Dec 2026): Yellow warbler on olive circle replaces the heron SVG. `src/app/favicon.ico` (tab icon; 16/32/48/64 only, ~19 KB — 128/256 dropped to save size), `src/app/apple-icon.png` (180×180, iOS home screen) — both auto-linked by Next.js App Router. Nav logo: `public/warbler-logo.png` (64×64, shown at 32px) next to the "My Birds" wordmark, in the desktop nav and mobile header.
- **GitHub**: Source at https://github.com/chilly-willlee/mybirds (all commits pushed).

### Compact Bird Card (Dec 2026)
- Tags as muted icons with hover/tap captions (`ui/tag.tsx`; photo count merged into Media), icon-led Last seen row that links to the checklist, `▶ N+ sightings` toggle, thumbnail floated right with source badge instead of caption. Applies to all screen sizes.
- Ages come from `src/lib/relative-time.ts`; icons in `src/components/icons/card-icons.tsx`; community photo credit popover in `example-bird-photo.tsx`.

### Compact Filters + Mobile Header (Dec 2026)
- ZIP and species share one search button; radius is a dropdown (slider component removed). Inputs are 16px on mobile so iOS Safari does not zoom on focus.

### Home Photo Carousel (Dec 2026)
- `photo-carousel.tsx` replaces `photo-strip.tsx` (CSS scroll-snap, no library). `PhotoHighlights` picks photos on the server with `pickHighlights`, so the set does not change after hydration. Portrait detection uses the stored width/height first, then the loaded image.

### Species Photo Gallery (Dec 2026)
- `photos/carousel.tsx` holds the swipe track, arrows and dots shared by the home carousel and `photo-gallery.tsx`.
- "Don't show" saves only after the Undo window ends, or when the gallery closes or the page is hidden. This keeps Undo available for single-photo species, whose gallery unmounts once the hide is saved. Photo order is fixed while the gallery is open, so highlighting does not move the current photo.

### Photos Deleted from eBird (Dec 2026)
- Imports hide photos missing from the new CSV and list them in `missing-photos-notice.tsx` until dismissed.
- `user_photos.missing_state` added to the production database 2026-12-26 via SQL `ALTER TABLE`.

### Performance Defaults (Dec 2026)
- **Lookback default 7 → 3 days** (UI + API; API fallback was 14).
- **Radius default 10 → 5 mi** (UI, API, DB column default, localStorage + existing users migrated from 10 → 5).
- **Bird card**: hid "I've seen: N times" (always showed "never": Life List CSV imports store count 0); removed unused `showUserStats` / `isLoggedIn` props. "Last seen" was hidden too, then restored as `Last seen [time], N mi away · [location]` (no load-time cost: `obsDt` was already in the API response).
- **Deployed 2026-12-23** (commit d70a2bb, deployment `new-birds-g70pmlkfl`).

### ZIP Field Auto-Fill (Dec 2026)
- ZIP field on Birds Nearby pre-fills with the user's saved ZIP on every load.
- ZIP saved with location: `users.zip` (nullable, added via SQL `ALTER TABLE`) for logged-in users; `zip` in `newbirds-location` localStorage for visitors.
- If no ZIP is saved (older users, or after My Location), the location context reverse-geocodes lat/lng in the background and saves the result. This doesn't hold up the bird list.
- Fixed bug: "My Location" previously only worked when no location was saved; now every click applies (tracked via `fixCount` in `useGeolocation`) and the ZIP updates to match.
- No saved location → field stays blank.

### Last Seen Consistency Fix (Dec 2026)
- Bug: card said "Last seen 18 hours ago" while "Show recent sightings" listed a sighting from 3 hours ago. Cause: card list cached up to 30 min + fetched once at page load; sightings list fetched fresh; the newer checklist was submitted to eBird after the card snapshot.
- Fix: card updates to the newest sighting once the sightings list loads.
- Fixed species-route cache TTL units bug (`30 * 60` passed as ms = 1.8 s): now `CACHE_TTL.observations` (30 min). Repeat opens are served from cache (~10 ms vs ~0.5 s).

### eBird Rate-Limit Fix (Dec 2026)
- Bug: "Unable to load birds" after entering a new ZIP, persisting across filter changes. Cause: eBird 429s. Each new location fetched up to 200 checklists (cap set in Apr 2026), so 2–3 new locations used the 500/hour quota.
- Fix: notable-only checklists (max 20, 5 concurrent, stop on 429); recent + notable fetched in parallel; 6 h stale fallback; 503 + clear UI message when rate limited; species route capped at 10 + 5 checklists.
- Option not yet done: shared cache via Vercel Runtime Cache (free on Hobby: 1M reads / 200K writes per month) to replace the per-instance in-memory cache.

### Deployment Incident (2026-12-23)
- **Cause**: Vercel project had lost `EBIRD_API_KEY`, `DATABASE_URL`, `AUTH_SECRET`, `AUTH_RESEND_KEY` (only `AUTH_EMAIL_FROM` + `AUTH_URL` remained). Older deployments kept working because env vars are baked in at build time; any new build got none of them.
- **Impact**: ~3 min of 500s after promoting the new build. Domains were re-pointed to the April deployment (`b2dpm4d9k`) with `vercel alias set`; `vercel rollback` is limited to one deployment back on Hobby.
- **Fix**: Re-added the four vars from local `.env` to Production as Sensitive, then redeployed.
- **Lessons**: Before promoting, check `vercel env ls` lists all six production vars, then check the deployment's own URL. Domains had stopped auto-assigning from Apr–Dec 2026, so pushes to `main` had not reached production. After the redeploy, auto-assign worked again. Confirm with `vercel alias ls`.

## What's Next
- **Phase 2: Photo Showcase** (next roadmap phase; MVP considered complete) — see product-spec.md › Future Roadmap. 2a code written 2026-12-24; `user_photos` table created in the production database the same day. Tested signed in with a real export. Pushed to `main` 2026-12-24.
  - **Decided**: the user exports a CSV from their own Macaulay Library photos and uploads it; import all photos; ratings only rank and highlight (first photo per species, home page promotion); hybrids and uncertain IDs go in "Other"; subspecies groups go under the parent species; users can change the cover photo; locations show as `Locality, County, State, Country` with no coordinates; the app stays non-commercial.
  - **Verified**: a real 437-photo export includes catalog numbers, species codes and ratings. Cornell's CDN served three test photos at up to 2400 px; originals are not available to the app.
  - **Next**: monitor the live feature, then consider 2b. Local `.env` points at the production database, so local testing changes real data.
  - **Follow-ups**: review Cornell's terms manually; optionally email Macaulay Library about image use and automatic sync.
- Ask Cornell (macaulaylibrary@cornell.edu) about approved lookup of photos by checklist ID
- Monitor production for bugs from real usage
- Gather beta feedback
- Await Google Safe Browsing review (review request submitted; Chrome shows "Dangerous site" for new domain)

## Known Issues
- **Real checklist thumbnails unavailable**: `search.macaulaylibrary.org` is behind a bot check (found 2026-12-23; don't bypass it). Replaced with species photos and links to eBird.
- Rate limiter is in-memory (resets on server restart); fine for MVP
- Users' own photos load from undocumented Cornell CDN URLs; may break if they change
- `mergeLastSeenData` uses explicit SELECT → UPDATE → INSERT (not `onConflictDoUpdate`) due to Drizzle ORM requiring a unique CONSTRAINT (not just `uniqueIndex`) for conflict resolution
- Partial `DATABASE_URL` and `AUTH_SECRET` prefixes were exposed in a local session transcript on 2026-12-23; consider rotating
- Chrome shows "Dangerous site" warning for mybirds.app (Google Safe Browsing false positive on new domain; review submitted)
