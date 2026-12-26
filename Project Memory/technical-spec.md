# Technical Specification

## Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Framework | Next.js 14+ (App Router) | Server-side API key protection, full-stack MVP, built-in caching |
| Language | TypeScript | Type safety across eBird API responses and life list data |
| Validation | Zod | Runtime validation of all external data (eBird API, CSV uploads) |
| Testing | Vitest | Fast, native ESM, compatible with Next.js |
| CSV Parsing | Papa Parse | Battle-tested, handles encoding edge cases |
| Package Manager | pnpm | Fast, disk-efficient |
| Database | Neon PostgreSQL (serverless) | Serverless-compatible, no connection pooling needed |
| ORM | Drizzle ORM | Type-safe queries, lightweight, works well with Neon |
| Auth | Auth.js v5 + Resend | Magic link (passwordless), Drizzle adapter |
| Deployment | Vercel | Zero-config Next.js deploy; production at https://mybirds.app (alias: https://new-birds.vercel.app) |
| Version Control | GitHub | https://github.com/chilly-willlee/mybirds |

## Architecture

### eBird API Integration Layer

```
src/lib/ebird/
  client.ts          — HTTP client (fetch + x-ebirdapitoken header + retry + Zod validation)
  types.ts           — Zod schemas & TypeScript types for all eBird responses
  cache.ts           — In-memory cache with TTL + LRU eviction (swappable to Redis later)
  singleton.ts       — Shared EBirdClient + cache instances
  endpoints/
    observations.ts  — Recent & notable nearby observations
    taxonomy.ts      — Species taxonomy
    hotspots.ts      — Nearby hotspots
    regions.ts       — Species list by region
    checklists.ts    — Checklist details
```

### Life List Layer

```
src/lib/lifelist/
  csv-parser.ts      — Parse eBird CSV exports → deduplicated life list
  matcher.ts         — Compare observations against life list (lifer detection)
  types.ts           — Life list types
```

### Scoring Layer

```
src/lib/scoring/
  types.ts           — ScoredObservation, ReasonTag, SCORE_WEIGHTS
  rarity.ts          — Scoring engine + Haversine distance
```

### Database Layer

```
src/lib/db/
  index.ts           — Drizzle + Neon connection singleton (server-only)
  schema.ts          — All table definitions
  life-list.ts       — Life list CRUD: upsertFirstSeenList, mergeLastSeenData, getLifeList, etc.
  user-settings.ts   — User location + radius CRUD
  photos.ts          — User photo CRUD: importPhotos, addManualPhoto, setPhotoHidden, setCoverPhoto, getUserPhotos
```

### Auth

```
src/lib/auth.ts           — Auth.js v5 config (Drizzle adapter + Resend email provider)
src/lib/auth-helpers.ts   — getRequiredSession() (redirects to /auth/signin), getOptionalSession()
```

Note: no middleware.ts; route protection is handled at the page level via `getRequiredSession()`. The `/lifelist` route shows a CTA for logged-out users rather than redirecting.

### API Routes (Next.js Route Handlers)

```
src/app/api/
  auth/[...nextauth]/route.ts         — Auth.js handlers (GET/POST)
  birds/
    scored/route.ts                   — GET: scored + ranked Birds for You list
    nearby/route.ts                   — GET: recent nearby observations (proxy)
    notable/route.ts                  — GET: notable/rare observations (proxy)
    photos/route.ts                   — GET: one photo per species for up to 20 species (own photo, else iNaturalist)
    species/[speciesCode]/route.ts    — GET: per-species sighting detail
  lifelist/
    route.ts                          — GET: user's life list (sorted/filtered)
    upload/route.ts                   — POST: CSV upload → parse → DB write
  photos/
    route.ts                          — GET: user's photos; POST: import batch or one manual photo (JSON)
    [sourceId]/route.ts               — PATCH: hide/unhide, set cover
  settings/route.ts                   — GET/PATCH: user location + radius
  geocode/route.ts                    — GET: ?zip → lat/lng; ?lat&lng → { zip } (US only, null otherwise), via Nominatim; in-memory caches
```

## Key Design Decisions

### eBird API Constraints
- **No OAuth**: API key only (`x-ebirdapitoken`), stored server-side in `.env`
- **No user life list endpoint**: Life list imported via CSV upload
- **50km radius cap**: App max 25mi (~40km) stays within API limit; no geo-tiling needed
- **30-day lookback max**: `back` parameter capped at 30
- **Defaults (perf)**: `back` = 3 days and `radiusMiles` = 5 in UI, all `/api/birds/*` zod schemas, `users.radius_miles` column default, and `getUserSettings` fallback. Smaller window/radius = fewer eBird results and faster loads.
- **Card vs. sightings consistency**: The card list is a snapshot (page load + up to 30 min server cache); eBird checklists are often submitted hours late. When expanding the sightings toggle loads a newer sighting than the card's, the card's Last seen row (age, location, distance, checklist link) switches to it (`bird-card.tsx`, `latest`).
- **eBird quota**: API key allows 500 requests/hour and 25 per 5 s (see `ratelimit` / `ratelimit-policy` response headers), shared by all users. Keep per-request eBird calls low. `/api/birds/scored` fetches checklists only for notable sightings (max 20). `/api/birds/species` fetches only the newest 10 + 5 supplementary. `fetchChecklists` (`lib/ebird/fetch-helpers.ts`) runs ≤5 at a time and stops on the first 429.
- **Graceful degradation**: `cachedWithStale` keeps a 6 h `stale:` copy of each eBird result and serves it when eBird refuses. If the notable call fails, recent results still return. If recent fails with 429, the API returns 503 `{ code: "rate_limited" }`, and the UI (`lib/fetch-json.ts`) shows "eBird is limiting requests right now…".
- **Testing note**: local dev uses the same eBird key as production, so heavy local testing can starve the live site. Prefer mocked tests.
- **Cache TTLs are in milliseconds** (`cache.set(key, value, ttlMs)`); use `CACHE_TTL.*` constants rather than ad-hoc numbers.
- **Radius default migration**: Users with the old default (10) were moved to 5 via a one-off SQL `UPDATE`. Logged-out localStorage (`newbirds-location`) carries a version `v: 2`; on load, v1 entries with `radiusMiles: 10` are rewritten to 5. Schema changes are applied with `drizzle-kit push` (the `drizzle/` migration snapshots are stale — don't use `generate`/`migrate`).

### Life List CSV Import Strategy

Two separate CSV downloads from `ebird.org/lifelist` are supported:
- **First Seen CSV**: Sort by "Date first observed" → `upsertFirstSeenList` (full replace, writes `firstObs*` columns)
- **Last Seen CSV**: Sort by "Date last observed" → `mergeLastSeenData` (updates `lastObs*` for existing, inserts new)
- **My Data export**: One row per observation → `upsertLifeList` (full replace, populates both `firstObs*` and `lastObs*`)

The parser always places the CSV date in `firstObservation`; the upload route swaps it to `lastObservation` when type is "last-seen".

`mergeLastSeenData` uses explicit SELECT → UPDATE → INSERT (not `onConflictDoUpdate`) because Drizzle ORM's conflict resolution requires a unique CONSTRAINT; we only have a `uniqueIndex`, which is not recognized as a conflict target.

### Photo Showcase (Macaulay Library CSV)

- `lib/photos/csv-parser.ts` parses the ML export **in the browser**; only the needed fields are sent, in batches of 1,000 (Vercel caps request bodies at 4.5 MB). Coordinates and sighting notes never leave the browser.
- `user_photos` is separate from `life_list_entries` because life list uploads delete and re-insert that table. Photos join by `parent_scientific_name` = life list `scientific_name`.
- The composite primary key (`user_id`, `source`, `source_id`) lets `importPhotos` use `onConflictDoUpdate`. Re-imports update ratings and details but never touch `is_cover` or photos the user hid.
- After all import batches, `hideMissingPhotos` hides visible CSV-imported photos whose catalog numbers are not in the file. Manually added photos are skipped. It asks for confirmation when at least 5 photos and more than 10% are missing, or when the file has 10,000+ rows (eBird's export limit).
- `user_photos.missing_state`: `hidden` (auto-hidden, notice showing), `dismissed` (auto-hidden, notice dismissed), `kept` (user chose "Show again"; never auto-hidden while still missing), or null. An auto-hidden photo that returns in a later export is shown again.
- `lib/photos/photos.ts` holds ranking, grouping and home page selection (4+ average, 2+ ratings, one photo per species, max 12). `is_other` marks hybrids, slashes and spuhs.
- Images load straight from Cornell's CDN (undocumented URLs); no files are stored.

### Bird Card Photos

- `useSpeciesPhotos` requests photos for all visible cards in one call per 20 species, instead of one call per card.
- `lib/photos/species-photos.ts` looks up iNaturalist (max 5 at a time). If the main photo's license is not allowed, it uses the first allowed photo from the taxon's gallery. No-derivatives photos are skipped because cards crop images.
- `/api/birds/scored` adds `photoChecklist` (newest fetched checklist with photos of the species); no extra eBird calls.

### Caching Strategy

| Data | TTL | Cache Key |
|------|-----|-----------|
| Observations | 30 min | `obs:{lat2dp}:{lng2dp}:{dist}:{back}` |
| Notable observations | 30 min | `notable:{lat2dp}:{lng2dp}:{dist}:{back}` |
| Taxonomy | 24 hours | `taxonomy` |
| Hotspots | 6 hours | `hotspots:{lat2dp}:{lng2dp}:{dist}` |
| Checklists | 24 hours | `checklist:{subId}` |
| Species sightings | 30 min | `species:obs:{lat2dp}:{lng2dp}:{dist}:{back}:{speciesCode}` |
| Example species photos | 30 days | Next.js data cache, by iNaturalist URL |

Lat/lng rounded to 2 decimal places (~1.1km) to increase cache hit rate.

### Scoring Signals

| Signal | Weight |
|--------|--------|
| Lifer (logged-in only) | 1000 |
| Notable (eBird rarity flag) | 500 |
| Checklist documentation (observer notes) | 150 |
| Recency bonus (proportional, today = max) | 150 |

### Security
- eBird API key: server-side only, never in client bundles or responses
- Auth secret + Resend key: `.env` only, `import "server-only"` in all DB/auth modules
- CSV upload: content-type validation, 10MB max, server-side parsing
- API route rate limiting: 30 req/min per IP (in-memory, resets on restart)
- All inputs validated with Zod at system boundaries
- `/settings` protected via `getRequiredSession()` (redirects to sign-in); `/lifelist` shows CTA for logged-out users

### Species Matching
- Match by **scientific name** (universal across locales), not common name
- Taxonomy endpoint provides `speciesCode` ↔ `sciName` mapping
- `speciesCode` enriched at import time via taxonomy cache
