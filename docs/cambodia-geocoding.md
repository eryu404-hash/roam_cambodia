# 2026-12-27 — Cambodia geocoding and on-device place detection

[Support index](Implementation-Support.md)

## Purpose and status

The local prototype can now locate destinations beyond the Siem Reap snapshots. The import catalog includes 1,229 GeoNames records alongside 1,540 existing records. These are candidate locations, including duplicate names and approximate centers. Unknown names still use the [review flow](regional-matching.md). No automatic external geocoder call or new credential is required.

## Data and implementation

The [filtered index](../web/app/geonames.json) adapts the 2026-12-27 [GeoNames Cambodia dump](https://download.geonames.org/export/dump/KH.zip) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). From web, run `python3 server/build-geonames.py /path/to/KH.zip` to rebuild. Review the diff and preserve IDs. The importer selects travel categories and coordinates, replaces unreliable alternate names with selected Khmer labels and omits unrelated fields. Check new mappings locally before trusting them.

In web/app, catalog.ts matches complete names and prefers longer overlapping names. page.tsx supplies records for map review and saved IDs. MapView.tsx opens the first result's area. ImportForm.tsx and api/find-places/route.ts use the same lookup. GeoNames points may be city centers or a broad area. Coordinates come from records. A model suggestion alone cannot supply coordinates.

On macOS, npm run dev and npm run build run prepare-names.mjs, which uses Swift and Apple NaturalLanguage to compile server/place-names.swift into ignored target/place-names. The transcript routes use server/local-names.mjs to pass up to 12,000 characters through standard input without inheriting credentials. Up to two tagging processes run at once per module, each with a four-second timeout. Literal tags can identify a single-word candidate or suggest a name. Manual captions use local matching. No paid speech setting changed.

## Reproduce and diagnose

Import “From Phnom Penh to បាត់ដំបង and Kampot”. Kampot has both a town and a city entry. Earlier matching depended on whether English model tags were available. The matcher now checks both categories consistently and asks for a choice. “Koh Rong Sanloem” should not add Koh Rong unless it is also separately mentioned.

## Fix and recovery

If the compiler or model is missing, busy or times out, catalog and pattern matching continue. Check Swift tools and run node prepare-names.mjs from web. Rebuild and restart Next after changes. Revert the code and snapshot together for rollback. Saved IDs can be hidden until the corresponding snapshot is restored. No database migration.

## Verification

From web, npm test passed 23 checks and npm run build passed. With Next and Spring running, REQUIRE_APPLE_NAMES=true node integration/cambodia.mjs returned two local model tags for the synthetic approved transcript. node integration/link-map.mjs and node integration/request-guards.mjs passed. Live provider accuracy, Khmer model quality and background job durability remain untested. No new live TikTok request was made.
