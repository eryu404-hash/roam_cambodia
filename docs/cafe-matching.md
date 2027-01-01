# 2026-12-27 — City-only results for venue videos

[Support index](Implementation-Support.md)

## Reproduce and diagnose

A mixed Khmer and English post about several Siem Reap stops returned only the GeoNames city. The transcript included Kyoto Matcha House, missing from the catalog. Other stops had uncertain transcription. The dashboard also discarded unconfirmed hints. The URL search query is excluded from matching.

## Fix and scope

web/app/catalog.ts adds two cafe records with approximate points. The venue pages describe [Kyoto Matcha House](https://studiomatcha.co/kyoto-matcha-house) and [Matcha Atelier](https://studiomatcha.co/matcha-atelier). Coordinates were checked against MatchaDB for [Kyoto](https://www.matchadb.com/cafes/kyoto-matcha-house-siem-reap-khm-8c0f960a07) and [Atelier](https://www.matchadb.com/cafes/matcha-atelier-siem-reap-khm-48d56d15c4). Review locations periodically.

A specific match for either cafe suppresses the redundant Siem Reap center. Contextual phrase rules suggest a possible yellow cafe and tile barbecue restaurant without asserting they are confirmed stops. The rules are narrow and do not identify every venue. No video ID or URL query triggers a place. web/app/page.tsx, api/find-places/route.ts and testing/page.tsx share these records. Dashboard and JSON export show hints separately from scored places. City-only responses now include a warning.

## Support and verification

No new key or dependency. Rebuild and restart Next to clear cached results. Export existing dashboard results before reloading. To reproduce with synthetic text, run npm test from web and see tests/catalog.mjs. If a pin is inaccurate, check the source and spelling, then correct or withdraw the record and rebuild. Existing saves may be hidden if a record is removed.

The live link changed from city-only to Kyoto Matcha House. Initial hints included shortened and mistranscribed duplicates, so the regression test checks suppression. All 27 tests passed. These are candidate results, not visual verification of the entire clip.
