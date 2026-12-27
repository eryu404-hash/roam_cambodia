# 2026-12-27 — Regional places and unfamiliar names

[Support index](Implementation-Support.md)

## Purpose and status

The local prototype can now match places outside central Siem Reap. Six featured entries, 959 [venue records](venue-review.md) and 575 regional records give 1,540 searchable records. Counts include duplicate sources. No database migration is required.

## Implementation

[Regional snapshot](../web/app/sites.json) © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Overpass data from 2026-12-27, bounds (13.1,103.55,13.85,104.35). Named historic sites, attractions, museums, viewpoints, campsites, waterfalls, peaks, beaches and places of worship were filtered and reduced to names, IDs, categories and points or centers. Refresh using stable IDs to preserve saves.

In web/app, catalog.ts matches selected transliterations, Khmer and English and records the matched catalog spelling. page.tsx presents ambiguous names for review. Identical names at identical coordinates are collapsed in matches after two Jungle Burger records produced the same choice. ImportForm.tsx offers editable, low-confidence suggestions for manual text, uploaded text and link transcripts. English cues and Khmer prefixes are incomplete. The OpenStreetMap link shares the reviewed term and Cambodia when opened. External results do not create Roam pins. Confidence labels are qualitative.

## Setup and diagnosis

Follow [setup](../README.md). The find-places route defaults to existing captions. Optional ROAM_AUTO_SPEECH=true in web/.env.local allows Supadata auto mode for authorized posts and can spend credits. Leave unset to avoid generated transcripts. Optional ROAM_LOCAL_MODEL names an installed local Ollama model. Use an offline model only. web/server/local-names.mjs sends up to 6,000 provider transcript characters to the local service on port 11434. Output is limited to short literal suggestions and cannot supply pins. If unavailable or slow, local patterns still work. Restart Next after changes. Matching IDs, evidence and suggestions can remain in process memory for an hour.

## Recovery and verification

Remove both options and restart to clear cached results and restore defaults. If a place is missing, enter a full name or check the external search spelling. Keep local saves if rolling back the snapshot.

21 web tests and production build passed. From web, node integration/link-map.mjs and node integration/request-guards.mjs passed. In Import, entering “ប្រាសាទបន្ទាយស្រី and Jungle Burger then go to Lotus Moon Cafe” produced an editable café suggestion and a Banteay Srei pin. Choosing a Jungle Burger branch added a second pin. Duplicate coordinate suppression has a regression test. Paid transcription and a live local AI model were not exercised. No live TikTok accuracy claim follows from these fixtures.
