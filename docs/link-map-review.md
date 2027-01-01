# 2026-12-28 — From a TikTok post to a saved pin

[Support index](Implementation-Support.md)

## Purpose and status

The main Import form previously stayed open when a transcript contained a known place and uncertain names. The local prototype now opens Explore immediately for a link with matches. Manual captions still use Show matches on map. The batch dashboard still requires full post URLs.

## Implementation and setup

Follow the [website setup](../README.md). No new dependency or migration. In web/app, ImportForm.tsx checks approved captions before requesting provider results. It ignores results after the form unmounts. page.tsx and style.css show suggestions separately. An exact unique local suggestion can be explicitly added for this view. Other suggestions offer a manual OpenStreetMap search which shares the selected name externally. City-only results explain their precision. [Venue matching](cafe-matching.md) remains limited by transcription and catalog coverage.

For short TikTok links, api/expand-link/route.ts calls web/server/share-link.mjs. Resolution contacts only validated HTTPS TikTok share paths, strips query parameters, checks each redirect and accepts only a canonical creator post. Limits include three hops, eight seconds and six expansion requests per minute per process. No provider credential is passed to TikTok.

## Reproduce and recover

Paste a TikTok creator post URL, leave the caption empty and select Find destinations. Review suggestions, click a pin, save, reload and check Saved. If a share link is expired or blocked, use a full creator URL. If captions are unavailable, enter a caption or use an authorized video. For a stale build, reload after restarting Next. Reverting this change does not modify saved IDs.

## Verification

Production build and 28 tests passed, including mocked share redirects and rejection of unrelated hosts. Request guards and approved transcript integration passed. Live browser verification on a bilingual post showed Kyoto Matcha House, two unconfirmed hints, the correct venue details and a saved place after reload. Removed the temporary save. Confirming Matcha Atelier in a test view added only that pin. A fresh import restored the original suggestions. No real short link or visual verification of all stops was available.
