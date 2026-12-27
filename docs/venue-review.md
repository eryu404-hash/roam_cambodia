# 2026-12-27 — Local venue matching and request safeguards

[Support index](Implementation-Support.md)

## Purpose and status

Local prototype. The six featured places missed other named destinations. Import now also checks 959 central Siem Reap records. These are possible locations. A place may have closed, moved or appeared more than once in the data.

## Implementation

Follow the [website setup](../README.md). No migration or new key is needed. The [venue snapshot](../web/app/venues.json) is © OpenStreetMap contributors, available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Overpass snapshot dated 2026-12-27, bounds south 13.325, west 103.82, north 13.4, east 103.91. Named nodes, ways and relations for cafes, restaurants, hotels, guest houses, museums and attractions were filtered and reduced to identifiers, names, categories, points or centers and descriptions. Preserve OSM IDs during refresh for browser saves.

In web/app, catalog.ts matches names locally in ImportForm.tsx and on the server in api/find-places/route.ts. The provider receives the canonical public URL when local captions are missing. Its transcript stays on the server and the response contains IDs. No external geocoder receives captions. Map tiles reveal the viewed area to the tile host. The TikTok preview contacts TikTok. Only public approved transcripts belong in media/approved.

page.tsx and style.css present branch choices and private saves. Same normalized display names wait for a choice. Single-word Latin venue names require a standalone query or adjacent category to reduce accidental pins. Variants and mixed-language speech can still cause misses. Home and default Explore retain six featured places.

## Reproduce and diagnose

Import a caption containing Jungle Burger and UP2U Guesthouse. Show matches on the map. Compare duplicate locations on OpenStreetMap, choose one or leave it unpinned. An unknown name gets no invented coordinates. Try a complete Khmer or English name if a match is missing.

## Fix and recovery

Keep both services local. The lookup checks origin and host, JSON and an 8 KiB body limit. HTTP 429 can mean two requests in progress or six new lookups per minute per process. Wait a minute and retry. Restart Next after replacing an exposed provider key in web/.env.local or rebuilding the snapshot to clear cached IDs. next.config.mjs restricts framing and browser permissions. api/analyze/route.ts passes an explicit environment to media tools. Check PATH if OCR breaks. This does not isolate the filesystem. Public deployment still needs access controls, shared quotas and isolated media processing. Roll back the web changes together and preserve local storage, since removed IDs can disappear from Saved.

## Verification

18 web tests and production build passed. With both services running, node integration/request-guards.mjs and node integration/link-map.mjs from web passed invalid request checks, browser headers and approved transcript matching. From the root, node media/smoke.mjs passed invalid clip, origin and OCR checks. Live provider accuracy, load limits and interactive branch selection remain unverified in this change.
