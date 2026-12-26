# My Birds — Product Specification (MVP)

## Overview

**My Birds** is a web application that helps birders discover bird species they haven't seen yet by surfacing recent nearby sightings. Users import their eBird life list via CSV, and the app compares it against local sightings to highlight new birding opportunities.

---

## Problem Statement

Birders maintaining life lists often miss opportunities to spot new species because:
- They don't know what birds are currently in their area
- Manually cross-referencing eBird sightings against their life list is tedious
- There's no proactive notification when a "lifer" opportunity appears nearby

---

## Target Users

**Primary Persona: The Life List Birder**
- Actively maintains a life list on eBird
- Willing to travel within reasonable distance to see new species
- Checks eBird regularly but wants a more streamlined experience
- Values being notified about rare or new-to-them sightings

**Secondary Persona: The Curious Visitor**
- Interested in birding but may not have an eBird account (or hasn't connected one yet)
- Wants to see what interesting birds are around them right now
- May convert to a logged-in user after seeing the value of the app

---

## Core Features (MVP)

### 1. All Users

Features in this section are shared between logged-out visitors and logged-in users.

#### Birds Nearby

A paginated list (20 per page, "Show more" button) of relatively rare birds recently sighted near the user's location. Location is determined via browser geolocation (with a prompt) or by ZIP code.

**Location bar** (appears above the bird list, visible to all users):
- **Use My Location**: Icon-only button (location arrow) that triggers browser geolocation
- **ZIP code + species**: Two inputs sharing one magnifying-glass button (or Enter), which applies both. A blank or unchanged ZIP keeps the current location; an invalid ZIP shows an error and runs no search. ZIP is pre-filled on load with the saved ZIP; when location comes from "My Location" (or no ZIP was saved), it is looked up from the coordinates in the background.
- **Search radius**: Dropdown (1, 2, 3, 5, 10, 15, 20, 25 mi; default 5; a previously saved other value is kept as an option). Sits with the days and sort dropdowns: second row on mobile, same row on tablet/desktop

**Controls**:
- **Search**: Text input + **"Search" button** — pressing the button triggers a fresh scored-birds fetch filtered by species name. Typing alone does not trigger a fetch. Clearing the field and pressing Search returns the full unfiltered list.
- **Sort**: Score (default), Distance, Date, Alphabetical
- **Lookback**: 1 day, 3 days (default), 7 days (max)

All controls appear on the same row (wrapping on mobile).

**Scoring**: See [Rarity Scoring](#rarity-scoring) below.

**Species Entry Display** (one card per species, top to bottom):

| Line | Content |
|------|---------|
| Name | Common name (linked to eBird species page) followed by scientific name in italics in parentheses — e.g., `Varied Thrush (Ixoreus naevius)` |
| Tags | Muted icons under the name; hover or tap shows a caption. Lifer = outlined text; Rare = gem; Notes = document; Media = camera + photo count, whose caption links to the newest checklist known to have photos ("View on eBird"), or a play icon when no photo count is known. Omitted if no tags. |
| Photo | One thumbnail, floated right with card text wrapping around and beneath it; no caption. A badge overlaid bottom-left shows the source: green single-person = the user's own cover photo (tapping the photo opens their gallery for that species over the results); dark group = community (iNaturalist) photo, where tapping the badge shows photographer and license (required by Creative Commons) and tapping the photo opens iNaturalist. Omitted if neither exists. |
| Stats | `[eye-clock icon] [age] • [location] ([distance] mi)`, e.g. `20 hr • Coyote Point County Park (3 mi)`. The entire row links to the eBird checklist. Age: `N min` (< 1h), `N hr` (< 24h), then `N d`. Long locations wrap. |
| CTA | `▶ N+ sightings` toggle that expands the Species Detail section inline. Before expanding, N is the partial count already known (hence the +); once loaded it becomes the exact count: `▼ N sightings`. |

**Species Detail** (inline, below the card entry, loaded on demand):

A loading skeleton is shown while data is fetched. Once loaded, the detail section displays:

| Element | Content |
|---------|---------|
| Sighting count | Shown in the toggle itself: `▼ N sightings`, the count of unique recent sightings in the lookback window |
| Checklists | All recent nearby checklists for this species, listed as `[age] • [location] ([distance] mi) • [camera icon] N`. The entire row links to the eBird checklist; long locations wrap. Photo count is per-species (from `mediaCounts.P` in the eBird checklist view API) and omitted when there are no photos. |

Tapping the toggle again collapses the section.

### 2. Logged-Out Mode

Visitors who have not signed in see a curated landing experience designed to showcase the app's value and encourage sign-up.

The logged-out landing page displays the Birds Nearby list (see [All Users](#1-all-users)) alongside CTAs to sign up.

**Call to Action**:
- Prominent CTA: "Sign up to import your life list and see which of these you haven't spotted yet"
- Secondary CTA: "See your full life list and discover new birds nearby"
- CTA appears at the top and bottom of the Birds Nearby list

### 3. Authentication

- **Magic link (email-only)**: Passwordless auth via email. No passwords to manage.
- **No eBird OAuth**: The eBird API does not support OAuth. User authentication is independent of eBird.
- Life list data is imported via CSV upload (see below).

### 4. Logged-In Mode

#### Birds Nearby (Logged-In)

Logged-in users see the same Birds Nearby list as logged-out users (see [All Users](#1-all-users)), with one addition: species not on the user's life list are tagged as **"Lifer"** and receive the highest rarity score weight. (The "I've seen: N times" personal sighting count is currently hidden: it was unreliable.)

**Additional Species Entry Lines (Logged-In)**:
| Line | Content |
|------|---------|
| Lifer tag | "Lifer" reason tag added to the tags line if species is not on the user's life list |

#### Life List Screen

Displays all bird species the user has observed in their lifetime, sourced from their uploaded CSVs. Headline: **"Life List"**.

**Data Source**: Two separate Life List CSV downloads from `https://ebird.org/lifelist?time=life&r=world`. The eBird Life List page has a sort order control; the CSV's `Date` column reflects whichever date is the active sort key:
- **First Seen CSV**: Sort by "Date first observed" before downloading. `Date` = date of first sighting.
- **Last Seen CSV**: Sort by "Date last observed" before downloading. `Date` = date of most recent sighting.

Both CSVs share the same file format. They are uploaded separately using the type selector in the upload controls.

**Upload Controls** (shown above the species list):
- **Two upload buttons**: `Upload CSV: [First Seen] [Last Seen]` — each button opens a file picker and uploads directly as that type.
- **Import status**: Two status lines, one per type — e.g. `First seen: 847 species · Feb 5, 2026` and `Last seen: 847 species · Feb 5, 2026`. Each shows "not uploaded" until that type has been imported.
- **Download link**: `Download from eBird ↗` links to `https://ebird.org/lifelist?time=life&r=world`.

**Display Controls** (search row, below upload controls; wraps on mobile):
- **Search**: Text search by species name
- **Sort**: Newest first (default), Oldest first, A–Z, Z–A, Taxonomic. Date-based sort options (Newest/Oldest) sort by whichever date mode is active.
- **Date mode toggle**: Segmented control `[First Seen | Last Seen]` — always shown. A mode is greyed out (disabled with tooltip "Upload [First/Last] Seen CSV to enable") if that CSV has not been uploaded yet.
- **Total count**: Displayed above the upload controls, e.g. `342 species`

**Species Entry Display**:

| Line | Content |
|------|---------|
| Line 1 | `[Common Name] (Scientific name)` — common name links to eBird species page (`/species/{speciesCode}`). "Seen N times ↗" shown right-aligned, linking to `https://ebird.org/lifelist?r=world&time=life&spp={speciesCode}` (only shown when observationCount > 0 and speciesCode available). |
| Line 2 | `First seen: [date] · [location]` or `Last seen: [date] · [location]` depending on date mode. Date links to its eBird checklist. Location links to eBird life list for that location (if locationId available). If the selected mode's data is missing for a species, falls back to the other mode's date. |
| Line 3 | `[📷 Show photos]` — on-demand photo thumbnails from last-spotted checklist. Up to 3 thumbnails, each linking to the checklist. Only shown when speciesCode and last checklist ID are available. |

**Links**: No underline by default; underline appears on hover. Consistent with Birds for You styling.

**Merge strategy**: Species lists from both CSVs are unioned. A species present in only one upload retains only that date; the missing date falls back to the available one for display purposes. Species are keyed by scientific name.

**Data notes**:
- `observationCount` ("Seen N times") is only populated from My Data CSV imports. Life List CSV imports do not include a total observation count; the field is set to 0 and "Seen N times" is hidden.
- `speciesCode` and `locationId` are populated at import time. Older imports may require re-upload.

#### User Profile Settings

##### Life List Import
- **Upload controls on Life List screen** (not in Settings): the upload type selector, CSV upload button, and import status are located directly on the Life List screen above the species list.
- Settings screen does not have a separate life list section.

##### Location Settings
- All location controls (Use My Location, ZIP code, radius) live on the Birds for You screen
- No location settings in this screen

---

## Rarity Scoring

Used by both the logged-out and logged-in Birds for You. A species is scored by a weighted combination of signals:

| Signal | Weight | Description |
|--------|--------|-------------|
| Lifer | 1000 (logged-in only) | Species not on the user's life list — the most valuable recommendation |
| Notable (eBird rarity) | 500 | Species flagged as rare by eBird's regional rarity system |
| Media | 300 | The specific species has at least one photo, audio, or video submission on a nearby checklist — indicates a sighting of higher importance requiring evidence |
| Checklist notes | 150 | Species with observer-written descriptions or notes on the checklist (indicates likely rare/confirmed sighting) |
| Last spotted | 150 | Proportional recency bonus: +150 for observations from today, scaling down to 0 for the oldest observation in the lookback window. Rewards very fresh sightings without a hard cutoff. |

Signals stack — a species can score across multiple signals simultaneously. Results are sorted highest score first.

Each species entry displays one or more **reason tags**:
- **"Lifer"** (logged-in only) — species is not on the user's life list
- **"Rare"** — species flagged as notable by eBird
- **"Media"** — the specific species has at least one photo, audio, or video on a nearby checklist
- **"Notes"** — observer wrote a description or notes for this species observation

---

## Screen Specifications

### Responsive Design Requirements

| Breakpoint | Target |
|------------|--------|
| Mobile | 320px – 767px |
| Tablet | 768px – 1023px |
| Desktop | 1024px+ |

### Navigation

- **Mobile**: Top header with logo and Sign in / Sign out (scrolls with the page), plus bottom tab bar (Birds Nearby, Life List)
- **Desktop**: Left sidebar or top navigation bar
- Location and radius controls are shown inline on the Birds for You screen, not in the navigation bar

### Screen: Logged-Out Landing

```
┌─────────────────────────────────────────┐
│  My Birds                     [Sign in] │
├─────────────────────────────────────────┤
│                                         │
│  ┌─────────────────────────────────┐    │
│  │ Discover your next lifer.       │    │
│  │ [Sign up with email →]          │    │
│  └─────────────────────────────────┘    │
│                                         │
│  BIRDS NEARBY                           │
│                                         │
│  [➤] [ZIP] [Species________] [🔍]       │
│  [5 mi ▼] [3 days ▼] [Best match ▼]     │  ← tablet/desktop: same row as above
│                                         │
│  ┌─────────────────────────────────┐    │
│  │ Varied Thrush (Ixoreus naevius) │    │
│  │ 🏷 Rare                         │    │
│  │ [photo] [photo]                 │    │
│  │ 8 mi away · Tilden Park          │    │
│  │   Tilden Regional Park          │    │
│  │ ▶ 2+ sightings                  │    │
│  └─────────────────────────────────┘    │
│  ...                                    │
│  [Show more (12 remaining)]             │
│                                         │
│  ┌─────────────────────────────────┐    │
│  │ [Sign up with email →]          │    │
│  └─────────────────────────────────┘    │
│                                         │
└─────────────────────────────────────────┘

Tablet/desktop — location bar condenses to one row:
  [➤] [ZIP] [Species____] [🔍] [5 mi ▼] [3 days ▼] [Best match ▼]
Tablet/desktop — controls on one row:
  [Search_______________________] [Search] [Score ▼] [7d ▼]
```

### Screen: User Profile Settings

```
┌─────────────────────────────────────────┐
│  ⚙️ Settings                            │
├─────────────────────────────────────────┤
│                                         │
│  LIFE LIST                              │
│  ┌─────────────────────────────────┐    │
│  │ 342 species imported            │    │
│  │                                 │    │
│  │ [Upload CSV]                    │    │
│  │ Download from eBird ↗           │    │
│  └─────────────────────────────────┘    │
│                                         │
│└─────────────────────────────────────────┘
```

### Screen: Life List

```
┌─────────────────────────────────────────┐
│  Life List                              │
├─────────────────────────────────────────┤
│  342 species                            │
│  Upload CSV: [First Seen] [Last Seen]   │
│  Download from eBird ↗                  │
│  First seen: 847 species · Feb 5, 2026  │
│  Last seen:  not uploaded               │
├─────────────────────────────────────────┤
│  [Search...]  [Newest ▼]  [First|Last*] │  ← *Last greyed if not uploaded
├─────────────────────────────────────────┤
│  ┌─────────────────────────────────┐    │
│  │ American Robin          Seen    │    │
│  │ (Turdus migratorius)  42 times ↗│    │
│  │ First seen: Mar 15, 2024 ·      │    │
│  │   Central Park, NY              │    │
│  │ [📷 Show photos]                │    │
│  └─────────────────────────────────┘    │
│  ...                                    │
└─────────────────────────────────────────┘

Tablet/desktop — controls on one row:
  Upload CSV: [First Seen] [Last Seen]  [Download from eBird ↗]
  First seen: 847 species · Feb 5, 2026 | Last seen: 847 species · Feb 5, 2026
  [Search species.......] [Newest ▼] [● First Seen | Last Seen]
```

---

## Branding Direction

### Name & Tagline
- **Name**: My Birds
- **Domain**: mybirds.app
- **Tagline**: "Discover your next lifer"

### Color Palette

| Role | Color | Hex | Usage |
|------|-------|-----|-------|
| Primary | Forest Green | `#2D5A3D` | Headers, primary buttons, links |
| Secondary | Sky Blue | `#5BA4D9` | Accents, notification badges |
| Accent | Golden Yellow | `#F4B942` | Highlights, "rare" badges, CTAs |
| Background | Warm White | `#FAF9F7` | Page backgrounds |
| Surface | Cloud White | `#FFFFFF` | Cards, panels |
| Text Primary | Charcoal | `#2C3E40` | Body text |
| Text Secondary | Slate Gray | `#6B7C7E` | Captions, metadata |

### Typography

- **Headings**: Inter (semi-bold) — clean, modern, highly legible
- **Body**: Inter (regular) — consistent family for UI
- **Scientific names**: Inter (italic)

### Visual Style

- **Aesthetic**: Clean, naturalistic, trustworthy
- **Imagery**: Subtle watercolor-style bird silhouettes as background accents
- **Icons**: Rounded, friendly line icons (Feather Icons or similar)
- **Cards**: Soft shadows, rounded corners (8px radius)
- **Micro-interactions**: Gentle transitions, subtle hover states

### Logo Concept

A minimalist bird silhouette (perhaps a warbler or thrush in flight) integrated with a location pin or compass element. The mark should work at small sizes for favicon/app icon use.

**Current mark**: Yellow warbler perched on a branch, in an olive-green circle with a yellow border. Used as favicon, Apple touch icon, and in the desktop nav beside the "My Birds" wordmark.

---

## Technical Considerations

### API Integration

**eBird API v2** (https://documenter.getpostman.com/view/664302/S1ENwy59)
- **API key authentication** (developer key via `x-ebirdapitoken` header, stored server-side only)
- No OAuth flow available — eBird API does not support user-specific data access
- User life list imported via CSV upload (not available through API)
- Query recent nearby observations (`/data/obs/geo/recent`) — one entry per species (most recent globally)
- Query notable/rare observations (`/data/obs/geo/recent/notable`) — one entry per checklist for notable species
- Query per-species recent observations (`/data/obs/geo/recent/{speciesCode}`) — one entry per location, used for Species Detail sighting count and checklist list
- Species taxonomy (`/ref/taxonomy/ebird`)
- Checklist details (`/product/checklist/view/{subId}`) — used to check species-level `comments` field for documentation scoring
- **Radius limit**: Max 50km per query; app max 25mi (~40km) stays within limit

**Macaulay Library** (Cornell Lab)
- Checklist photo thumbnails were removed Dec 2026: the unofficial search endpoint now sits behind a bot check, and the eBird API gives photo counts (`mediaCounts.P`) but no photo IDs. Restoring them needs access from Cornell.
- Users' own imported photos load from Cornell's CDN (see Phase 2a)

**iNaturalist**
- Example species photos via `https://api.inaturalist.org/v1/taxa` (exact scientific name match)
- Only CC0, CC BY, CC BY-SA, CC BY-NC and CC BY-NC-SA photos are used, always with visible credit. NC licenses require the app to stay non-commercial.
- Cached 30 days

**Nominatim (OpenStreetMap)**
- ZIP code → lat/lng geocoding for US ZIP codes
- Cached permanently server-side per ZIP code

### CSV Format Support

Three eBird CSV import variants are supported:
- **Life List CSV – First Seen** (`ebird.org/lifelist`, sorted by "Date first observed" → Download CSV): one row per species; `Date`/`SubID`/`LocID` reflect the first sighting. Populates `firstObs*` columns.
- **Life List CSV – Last Seen** (`ebird.org/lifelist`, sorted by "Date last observed" → Download CSV): same format; `Date`/`SubID`/`LocID` reflect the most recent sighting. Populates `lastObs*` columns.
- **My Data export** (`ebird.org/downloadMyData`): one row per observation; columns include `Submission ID`, `Taxonomic Order`. Populates both `firstObs*` and `lastObs*` from the earliest/latest rows, and `observationCount` from total row count per species.

The two Life List CSV variants use the same parser; the upload type selector in the UI determines which DB columns are written.

### Data Refresh Strategy

| Data Type | Refresh Frequency |
|-----------|-------------------|
| User's life list | On CSV re-import (user-triggered) |
| Nearby sightings (all species) | Cached 30 minutes |
| Per-species sightings (Species Detail) | Cached 30 minutes |
| Checklist details (comments) | Cached 24 hours |
| Example species photos (iNaturalist) | Cached 30 days per species |
| Taxonomy | Cached 24 hours |
| ZIP code geocoding | Cached permanently |
| User location | On-demand (user-triggered) |

### Performance Requirements

- Initial page load: < 3 seconds
- Life list render: < 2 seconds for 500+ species
- Nearby sightings query: < 2 seconds

---

## Success Metrics

| Metric | Target (MVP) |
|--------|--------------|
| Logged-out → sign-up | 15% of logged-out visitors create an account |
| User activation | 70% of signups upload their eBird life list CSV |
| Engagement | 3+ sessions per week per active user |
| Conversion | 10% of "Birds for You" views result in eBird checklist clicks |

---

## Out of Scope (MVP)

The following features are deferred to future releases:

- Push notifications or email alerts for new nearby species
- Multiple saved locations / "trip mode"
- Social features (following other birders, sharing)
- In-app bird identification
- Offline-first / PWA functionality
- Native mobile apps (iOS/Android)
- Seasonal rarity scoring (out-of-season vagrants, early/late migrants)
- Address autocomplete / map-based location picker
- Bird photo showcase, upload, or management (in-app) — planned for Phase 2 (see [Future Roadmap](#future-roadmap))

---

## Future Roadmap

### Phase 2: Photo Showcase (next phase)

**Goal**: Let signed-in users see their best bird photos inside My Birds, organized by species alongside their life list.

#### 2a. Macaulay Library photos (first iteration)

eBird photos are stored in the Cornell Lab's Macaulay Library (ML).

- **Import by CSV (decided)**: The user opens their own photos in ML search while signed in to eBird ("My media"), clicks **Export** (up to 10,000 rows), and uploads the CSV to My Birds. No account linking and no scraping.
- **All photos are imported (decided)**: There is no rating cutoff.
- **Ratings only rank and highlight (decided)**: They choose each species' first photo and which photos are promoted on the home page. They never exclude a photo. Ratings are community averages (any eBird user can rate a photo, including the photographer), not the user's own rating.
- **Photo order (decided)**: Within a species, sort by average rating, then number of ratings, then newest. Unrated photos follow rated ones, newest first.
- **Cover photo (decided)**: The top-ranked photo is the default cover. The user can pick a different one, and the choice survives a refresh.
- **"Other" group (decided)**: Hybrids and uncertain IDs (e.g. "Rufous/Allen's Hummingbird") go in "Other", not under a species.
- **Subspecies groups (decided)**: Shown under the parent species, matched by `Parent Species` (e.g. "Red-shouldered Hawk (California)" under Red-shouldered Hawk).
- **Location (decided)**: Show the eBird location name plus region, as eBird does: `Locality, County, State, Country` (e.g. "Golden Gate Park--Middle Lake, San Francisco, California, United States"). Do not store coordinates or sighting notes.
- **Manual add**: The user can add any other ML photo by pasting its ML catalog number or URL (e.g. `ML123456789`). The user picks the species.
- **Refresh**: "Refresh photos" walks the user through a new export and upload, which adds new photos and updates ratings. Automatic background refresh is not possible without official ML access.
- **Removal**: The user can hide any photo, whether it was imported or added manually. Photos the user hides stay hidden after a refresh.
- **Photos deleted from eBird (decided)**: Imported photos missing from a new export are hidden automatically and listed on the Life List page, each with "Show again", until the user dismisses the notice. If many are missing (at least 5 and over 10%) or the file reaches 10,000 rows, the app asks first, because the export may be filtered or cut off. Manually added photos are never auto-hidden, and "Show again" survives later imports.

**ML export format** (checked 2026-12-24 against a real 437-photo export)

| Use | Columns |
|-----|---------|
| Photo | `ML Catalog Number` (unique; digits only, no "ML" prefix), `Format`, `Original Image Height`, `Original Image Width` |
| Species | `eBird Species Code`, `Common Name`, `Scientific Name`, `Parent Species`, `Taxon Category` |
| Rating | `Average Community Rating`, `Number of Ratings` |
| Sighting | `Date` (YYYY-MM-DD), `eBird Checklist ID` |
| Location | `Locality`, `County`, `State`, `Country` |
| Credit | `Recordist` |

- The file starts with a UTF-8 BOM.
- Unrated photos have a rating of `.00` and `0` ratings. Check `Number of Ratings` so they are treated as unrated, not zero-star.
- Import only rows where `Format` is `Photo`.
- `Taxon Category` values in the sample: `Species`, `Group` (subspecies group), `Slash` (uncertain) and `Hybrid`. Other values may exist.
- `Locality` can be a hotspot or a personal location, and the file does not say which. A personal location name could reveal a home address, so revisit this before adding any public photo page.
- Rows have the photographer's name but no user ID (it appears only in the filename), so the file does not prove who owns the photos.
- Why there is no rating cutoff: in the sample, 254 of 437 photos were unrated, and a 4-star minimum would have left 71 of 122 bird types with no photo.

**Image sizes**: Load images from Cornell's CDN at `https://cdn.download.ams.birds.cornell.edu/api/v2/asset/{catalogNumber}/{size}`. Sizes 320, 640, 900, 1200, 1800 and 2400 (px, long edge) worked for the three photos tested; larger sizes and originals returned 404. Use 320/640 for lists and 1200–2400 for the photo view. The URLs are undocumented and could change. Originals are available only to the signed-in owner, by hand, through eBird's "Download original" link.

#### 2b. Future iterations

- **Google Photos**: The user selects bird photos or albums through Google's Photos Picker. Google no longer lets apps read a user's whole library, and links to picked photos expire after about an hour, so My Birds must store its own copies.
- **iCloud Photos**: Apple offers no web API for iCloud Photos. Options are a public shared-album link, or the user exports and uploads.
- **Local upload**: Drag-and-drop upload from the user's device.
- **Species tagging** for photos from non-eBird sources: the user picks the species, with ML-powered suggestions later.
- **In-app ratings / favorites**, so that photos without ML ratings can be ranked.
- **Export** for sharing or printing.

#### Display

- **Life List page** (primary): Each species shows all of its photos, ranked by rating, with the best-rated photo first as the cover image. Unrated photos follow rated ones. Hybrids and uncertain IDs appear in a separate "Other" group.
- **Home page** (highlight): A "From your photos" carousel at the top of the page (logged-in only), showing one photo at a time with snap swiping, a "From your photos" header above and the species name (left) and position dots (right) overlaid on the bottom of the photo. Shows 5 random photos, re-picked on every page load, from all visible photos with an average rating of 4 or higher (any number of ratings), never two of the same species. Landscape photos fill the frame; portrait and square photos show in full with a blurred copy of the photo at the sides. 16:9 on all screens (landscape photos are cropped evenly top and bottom); edge to edge on mobile, rounded corners on tablet/desktop, with arrow buttons on devices with a mouse. No autoplay. Hidden when no photo qualifies. Clicking a photo opens the gallery on the home page; closing it stays there.
- **Visibility**: Signed-in user only. A public, shareable showcase page is a possible later addition.
- **Photo gallery** (one species, opened from any thumbnail): Swipeable like the home carousel, with uncropped photos, arrows on devices with a mouse, dots for up to 10 photos, and an "N of M" count beside the name. Below the photo: `[date] • [location]` linking to the eBird checklist; then `★ [rating] | Highlight | Don't show`; then the credit line. "Highlight" sets the cover photo ("Highlighted" once chosen; not shown for a single photo). "Don't show" hides the photo with a 6-second Undo.
- **Attribution**: The photo gallery shows the credit line "Species © Contributor's Name; Cornell Lab of Ornithology | Macaulay Library" and links to the photo's ML page. Thumbnails, including the home page strip, show no visible credit; opening one shows it.

#### Storage implications

| Source | What we store | Approx. size | Notes |
|--------|---------------|--------------|-------|
| Macaulay Library | Metadata only: catalog number, species code, average rating, rating count, date, location, checklist ID, photographer name, source (import/manual), hidden flag | ~0.5 KB per photo; 10,000 photos ≈ 5 MB in Postgres | Images are served from Cornell's CDN. No file storage needed. |
| Google Photos | Our own copies (links expire about 1 h after picking) | ~0.5 MB web copy + ~30 KB thumbnail per photo; 500 photos ≈ 265 MB | Needs file storage (e.g. Vercel Blob) |
| Local upload | Web-size copy (about 2048 px JPEG/WebP) + thumbnail; **originals stay with the user** | Same as above. Storing originals instead would be ~5–25 MB per photo (≈5 GB per 500) | Upload directly from the browser to storage (Vercel Functions cap request bodies at 4.5 MB). Strip location data from EXIF for privacy unless the user opts in. |
| iCloud | Depends on method (shared-album link vs export/upload) | Same as above if copied | |

- **Per-user quota** for stored copies (e.g. 500 photos or 1 GB).

**Pricing estimate for stored copies (Phase 2b only; prices as of Dec 2026, re-check before building)**

Assumptions: 265 MB per 500 photos; every user stores 500 photos; ~260 MB/user/month of viewing; each photo uploaded once.

| Option | 10 users (2.65 GB) | 100 users (26.5 GB) | 1,000 users (265 GB) | Notes |
|--------|------|------|------|-------|
| Vercel Blob — Hobby | Over limit | Over limit | Over limit | 1 GB storage / 10 GB transfer (≈3 full libraries). No overage billing: Blob is **blocked for 30 days** when a limit is exceeded. Hobby is for non-commercial use. |
| Vercel Blob — Pro | ~$20/mo | ~$20/mo | ~$20–35/mo | $20/mo plan with a $20 usage credit. Storage $0.023/GB-mo. Transfer included in Flat Rate CDN, or ~$0.05/GB per the docs example. Uploads ~$4.50–5 per 1M. |
| Cloudflare R2 | $0 | ~$0.30/mo | ~$5/mo | 10 GB free, then $0.015/GB-mo ($0.0185 for new accounts from Jan 2027). **Free egress.** 1M uploads/mo free. Separate vendor. |
| Supabase Storage | $0 | $25/mo | ~$29/mo | Free tier pauses after 1 week of inactivity (unsuitable). Pro $25/mo includes 100 GB storage and 250 GB egress. Adds a vendor beside Neon. |

- Storage is cheap at every scale. The differences come from plan fees and egress.
- **Decision for 2b**: Cloudflare R2 (cheapest; free egress; extra vendor) or Vercel Blob on Pro (simplest; same platform; $20/mo, which also lifts other Hobby limits).
- Phase 2a (Macaulay Library) needs no file storage, so it has no storage cost.
- AWS S3 is not included because its regional prices could not be verified.
- **Database**: new `user_photos` table (one row per photo, keyed by user + source + source ID). The ML phase adds no file storage.

#### Dependencies & risks (resolve before building 2a)

- **No official ML API**: No public or partner API was found for searching photos by contributor or reading ratings, and the eBird API has no user login or photo IDs. The unofficial search endpoint (`search.macaulaylibrary.org/api/v1/search`) returns a "Making sure you're not a bot!" challenge to server requests, which also broke the existing checklist photo thumbnails. Do **not** work around the challenge, and do not collect users' eBird logins or cookies.
- **Access (decided)**: User-exported CSV, as above. Optional follow-up: email macaulaylibrary@cornell.edu about automatic sync, use of the CDN image URLs, and permission to show the images. There is no published process or timeline for API access.
- **Non-commercial (decided)**: My Birds stays non-commercial. Cornell's help pages limit ML embedding/sharing to non-commercial use; revenue-generating use needs a license. Revisit this before adding any paid feature.
- **Terms still to review**: The eBird API Terms of Use and the Cornell Lab Terms of Use could not be read automatically and must be reviewed manually.
- **Possible second source**: The My Data export (`ebird.org/downloadMyData`) reportedly has an `ML Catalog Numbers` column, but no ratings, and it mixes photos with audio. Not checked against a real file.

#### Open questions

- Per-user storage quota for 2b?
- Storage provider for 2b: Cloudflare R2 or Vercel Blob (Pro)?

### Phase 3: Enhanced Discovery
- Multiple saved locations
- "Rare bird alerts" with configurable rarity threshold
- Historical sighting patterns ("Best time to see X")
- Seasonal rarity scoring

### Phase 4: Social & Community
- Follow other birders
- Share life list milestones
- Local birding hotspot recommendations
- Public photo showcase page (see Phase 2)

---

## Appendix

### Glossary

| Term | Definition |
|------|------------|
| Life list | A cumulative list of all bird species a birder has observed |
| Lifer | A bird species seen for the first time (added to life list) |
| Checklist | An eBird submission documenting birds observed at a location/time |
| Hotspot | A popular birding location tracked by eBird |
| Notable | eBird's designation for species rare or unusual for a given region |

### References

- eBird API Documentation: https://documenter.getpostman.com/view/664302/S1ENwy59
- eBird Life List: https://ebird.org/lifelist?time=life&r=world
- eBird Terms of Use: https://www.birds.cornell.edu/home/ebird-api-terms-of-use/

---

*Document Version: 3.3*
*Last Updated: April 2026*
