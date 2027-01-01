# 2026-12-27 — TikTok destination testing dashboard

[Support index](Implementation-Support.md)

## Purpose and status

Local evaluation tool for comparing predicted destination names against traveler-supplied expectations. It measures name matching. It cannot verify a particular branch or the accuracy of its coordinates.

## Setup and implementation

Follow [setup](../README.md). Open Me → Test TikTok destination accuracy or [the dashboard](http://127.0.0.1:3000/testing). Try demo runs three synthetic captions locally. For real evaluations, enter 1–20 full TikTok URLs, one per line. Append a vertical bar and comma-separated English or Khmer catalog names. A hyphen alone means no place is expected. Blank labels are unscored. Prepare links, check expectations, then run. Expected names stay in the browser. Set them before looking at predictions to reduce bias.

web/app/testing/page.tsx and testing.css provide the view linked from web/app/page.tsx. score.ts validates links, strips tracking, rejects duplicate video IDs and compares normalized name sets. web/tsconfig.json permits explicit TypeScript extensions for shared Node test imports without emitting JavaScript. No migration or new service. The dashboard loads the Spring catalog, checks local approved captions, then uses the [existing lookup route](provider-test.md) for missing captions. Requests are sequential, with provider attempts spaced at least 10.2 seconds apart per run. Existing server limits still apply. Provider requests can use credits. This is not a spending cap.

## Scoring and recovery

Exact percentage is the fraction of labeled successful rows with no missing or extra names. Duplicate branches count once by displayed name. Check coordinates separately. Spelling aliases outside the returned English and Khmer names may need manual correction. Failed or unscored rows do not change the percentage. Review failure counts alongside scores. Correcting expected names recalculates scores without another lookup.

Stop cancels the browser request and remaining queue. Server work already started may still incur costs. For failures check the local API, quota and [provider notes](provider-test.md). Retry pending and failed rows only. Export JSON before replacing a batch or leaving. Reports include video IDs, labels and results. Keep them private. No batch history is persisted by this page. Roll back by reverting the testing directory, tests, configuration and page link together.

## Verification

From web, npm test passed 26 tests and npm run build passed. tests/testing.mjs covers invalid links, duplicates, size, missing expectations, empty results, bilingual names and branch scoring. Browser demo showed two exact cases out of three with one missing and one extra name. Two temporary approved transcripts scored three correct names across two cases, including a Khmer expectation and a Kampot ambiguity. Fixtures removed. No live provider batch, paid generation or JSON download was tested.
