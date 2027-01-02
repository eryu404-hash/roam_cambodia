# Roam Cambodia implementation and support

Start with [local beta setup](../README.md), [accounts](local-accounts.md), [import history](import-history.md), [corrections](private-corrections.md), [reviewed names and nearby discovery](reviewed-discovery.md) or [testing](testing-dashboard.md). The [initial discovery notes](2026-12-19-discovery.md) describe the first implementation.

## Archived HTML prototypes

### Run the archived prototypes

Open [Roam Mobile](Roam-Mobile.html) for the original guest-first design. The [earlier comparison](Siem-Reap.html) has Journal, Map and Stories modes. Its bookmarks are memory-only. See [mobile design decisions](Mobile-Design.md) for the rationale.

Both files contain their own CSS, JavaScript, sample data and SVG illustrations. No build or database is required. For reproducible browser storage, run the following from the workspace root with Python 3 and the port available.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory outputs
```

Open [the local mobile page](http://127.0.0.1:8000/Roam-Mobile.html). Stop the server with Ctrl+C. This serves the outputs directory locally. The previous temporary preview on port 64008 may have expired. Bookmarks from another origin will not appear here.

## Implementation map

| User action | Where to look in Roam-Mobile.html | Expected behavior and tradeoff |
|---|---|---|
| Browse and search | places, art(), draw() | Six sample entries supply English names, Khmer names and categories. Search matches substrings. There is no translation or alias lookup. Inline artwork keeps the preview self-contained. |
| Navigate and filter | visit(), mode(), draw() | Home and Explore reuse the same entries. Switching sections resets search and category. Saved restricts results to bookmarks. |
| Open a place | detail(), dialog styles | Cards and map buttons open the same bottom sheet. The map uses illustrative positions and cannot provide directions. |
| Save as a guest | toggleSave(), storeGuest(), guestKey | A Set tracks indexes in memory. Storage holds a JSON array of English names under `roam.guest.places.v1`. Reload matches names to sample entries. This avoids account setup but renaming a place can break matching. Use stable IDs and a migration before changing the data model. |
| Try Import | visit(2), sheet(), detail(1) | The sample always opens Phnom Kulen. Reordering the dataset can change this match. There is no video request or extraction. |
| Open Me or sync | visit(4), showAuth(), syncNav(), authForm submit handler | Hash routes select login or registration. Sample submission changes an in-memory flag. Reload ends the demo session. No credentials are sent or accounts created. Bookmarks remain shared within this browser profile and origin. |

## Troubleshooting

| Symptom | Check first | Safe recovery and verification |
|---|---|---|
| Preview link refuses connection | Check the server is running and the URL uses the same host and port. | Start the local server above. Confirm Home shows six places. |
| Bookmarks disappear | Check the file version, browser profile, origin, storage permissions and the message on Saved. Inspect the storage key read-only in browser developer tools. | Return to the original profile and origin. Session-only mode cannot survive reload. Save one test place, reload, confirm it remains, then undo only the test save. |
| Saved list changes after editing sample data | Compare stored names with current English names. | Preserve the original data. Restore the matching name or test a migration on a copy. Never clear all browser storage to troubleshoot. |
| Search returns nothing | Check category, spelling and whether Saved is active. | Open Home, choose All and search for ភ្នំ. Expect Phnom Kulen. |
| Login succeeds but another phone is empty | Check whether this is still the HTML demo. | Cross-device sync is simulated. Return to the original browser. Do not request a real password. |
| Map, import or login appears inaccurate | Check the implementation map above. | Use a sample match and sample credentials. Live routing, extraction, accounts and cloud sync require future implementation. |

## Change history

- Updated the [README](../README.md) and [agent guide](../AGENTS.md) for the current local beta. Corrected the account status, explained default and alternate ports, and separated functional checks from the pending 20-video evaluation. The web suite passed 58 tests. Documentation only.

- [Reviewed spellings and nearby discovery](reviewed-discovery.md)

- [Private TikTok import history and local API ports](import-history.md)

- [Local registration, login, account favorites and video corrections](local-accounts.md)

- [Private TikTok corrections and hotel ordering](private-corrections.md)
- [Dashboard pin review, missed stops and timing](testing-dashboard.md#coordinate-review-and-beta-checks)

### Hotel context and ambiguous coordinates

In web/app/catalog.ts, GeoNames previously accepted a tag in “We bought a Diamond today” as a hotel and could use an earlier unrelated word to position a later hotel stop. For single-word hotels within sentences, require a lodging cue at the matched occurrence. Standalone names remain searchable. English stay phrases and Khmer hotel cues also check the OpenStreetMap catalog. “We stayed at Amansara” now offers two coordinate choices for review. Leave the stop unpinned if neither can be verified.

No provider or configuration changes. When a hotel is missed, add its full name and hotel category in the caption. Run node --test tests/*.mjs from web. The false-positive and ordering tests failed before the fix. All 50 tests and TypeScript passed after the change. Real video accuracy remains unmeasured.



### Preserve stop order after resolving ambiguous places

Import the caption “Koh Rong Sanloem then បាត់ដំបង then Koh Rong”. Previously the shorter island name inherited the first island’s position. web/app/catalog.ts now orders GeoNames results by the first accepted occurrence after discarding overlapping names. Khmer and Latin offsets use the same scale.

For “Bayon then Jungle Burger then Angkor Wat”, choose a branch and switch it. web/app/page.tsx and chooseBranch now retain the original stop groups instead of appending every branch choice. Expect the selected branch between the temples. Leaving it unpinned clears it. Removed suggestions stay removed and manually added places without an original position stay last.

No provider calls, migration or configuration changes required. Retry with a plain caption to distinguish ordering from missing transcript text. Rebuild and restart the local web process if it still serves a previous build. To roll back, revert these changes in the catalog, page and web/tests/catalog.mjs together. Both regression cases failed before the fix. All 48 web tests, TypeScript, a mixed-language check and an isolated production build passed. No live provider or browser test in this change.


### Local beta evaluation

See [coordinate review and beta checks](testing-dashboard.md#coordinate-review-and-beta-checks). Keep evaluation inputs, exports and business documents outside source control.


### Local import limits, quiet Khmer recordings and hotel matches

Previously the import routes buffered whole bodies after checking declared lengths. web/server/body.mjs now bounds reads for analyze (15 MiB), expand-link and find-places (8 KiB), cancels after 15 seconds and rejects incomplete bodies and malformed link JSON. Slow uploads may need a shorter clip. Keep the local origin restrictions. These checks do not replace production authentication or gateway limits.

media/speech.py uses media/audio_input.py to check FFmpeg output before loading audio (mono 16 kHz PCM16, 60 seconds maximum). Local Khmer mode removes DC offset and boosts quiet peaks above the silence threshold by up to 4x. Noise can also increase. Try Auto or correct the caption if recognition degrades. This does not change provider transcripts. No new dependencies.

In web/app/catalog.ts a phrase like ទៅសណ្ឋាគារAmansara can now suggest an offline GeoNames hotel using a category cue. Previously the one-word name could be missed. Check inferred locations and select among duplicate names. Missing venues still need manual review.

Verified 45 Node tests and TypeScript in web, plus two Python tests via .venv/bin/python -m unittest test_audio_input in media. With a local Next server, node media/smoke.mjs passed invalid media, cross-origin and OCR checks. Both link routes rejected foreign origins and non-TikTok URLs. Silent WebM in Khmer mode produced no transcript. Real speech and live provider accuracy remain unverified. If file watching fails locally, use WATCHPACK_POLLING=true npm run dev -- --webpack.


### Khmer stop boundaries and map evidence

In Import, try “បាយ័ន រួចទៅគូលែន បន្ទាប់មកអង្គរវត្ត និងបាយ័ន”. Previously the short mountain name was missed. The catalog now suggests Phnom Kulen for selected Khmer travel phrases and marks it for review. Check the order Bayon, suggested Phnom Kulen, Angkor Wat. Remove the suggestion if incorrect.

In web/app/catalog.ts, split Khmer venue hints at route transitions before applying length limits. Previously adjacent venue names could merge. Capitalized English cues such as Visit also work. Unknown names remain unpinned. MapView.tsx and page.tsx share evidence labels for markers, lists and details. Labels describe the evidence, not measured probabilities. This changes text matching only. No new services or settings.

For misses, check caption spelling, try separate names and review suggestions manually. Three regression cases failed before implementation. All 42 web tests including pin labels and a negative Khmer example passed afterward, along with TypeScript. Live speech quality and browser rendering remain unverified.


### Resume slow TikTok transcription jobs

Previously a retry after a polling timeout could submit the same post again. In web/app/api/find-places/route.ts the local server now shares an in-memory job store with web/server/transcript.mjs. After Supadata returns a job ID, retry the same video in the same speech mode within 15 minutes to resume polling. No setup change. The store holds up to 100 entries and no credentials or caption text. Expired entries are pruned on lookup. Terminal failure, completion or a missing job clears the reference.

Restarts, separate workers, eviction or a timeout before receiving an ID can still cause a new submission. If unsure, check the provider dashboard or enter a caption. Polling costs depend on the provider. No automatic resubmission on missing jobs.

Reproduce with the mocked processing responses in web/tests/provider.mjs. A timeout followed by a tracked URL variant produced one submission. Expiry and failure allowed new submissions. All 38 web tests and TypeScript checks passed. No live billing check.


### Ignore URLs in destination evidence

A caption containing only a TikTok URL with `?q=Angkor+Wat+Kampot` produced three matches because matching treated query words as speech. In `web/app/catalog.ts`, mentions, name hints and geocoding now remove HTTP(S) and www links before matching. Link import itself stays unchanged. Keep a space after URLs because adjacent text can be removed. For missing results retry with plain caption text. No new configuration or provider calls. The mixed Khmer and English case in `web/tests/catalog.mjs` failed before the change and passed afterward. All 36 web tests and TypeScript checks passed. Live transcription was not tested.


- **2026-12-16 — Discovery and account mockups.** Compared three layouts and added simulated login, registration and logout. Browser checks covered switching designs with a saved place and submitting sample credentials.
- **2026-12-16 — Mobile-first navigation.** Added Home, Explore, Import, Saved and Me. Browser checks covered saving, opening Saved and viewing the preset Phnom Kulen match.
- **2026-12-16 — Guest persistence.** Memory-only bookmarks were lost on reload. Added browser storage with an in-memory fallback. Saved Angkor Wat, reloaded, verified it appeared under Saved and removed the test bookmark. Previously lost in-memory saves cannot be recovered.
- **2026-12-19 — Support documentation.** Added this index, the [change template](Change-Template.md) and the workspace documentation rule. No application behavior changed. Reviewed source references and local links. The new server instructions and storage-denied fallback have not been tested in this review.

For future changes, copy the template into a dated Markdown note and link it here. Update the implementation map and troubleshooting steps when behavior changes.

- **2026-12-19 — [Discovery application](2026-12-19-discovery.md).** First API-backed website in the Project folder.

- **2026-12-19 — [Caption-assisted import](2026-12-19-import.md).** Replaces the preset result in the website.

- **2026-12-19 — [Local video analysis](2026-12-19-local-video.md).** FFmpeg, bilingual OCR and experimental Whisper transcription.

- **2026-12-19 — [Place-name recognition and TikTok preview](2026-12-19-place-names.md).** Includes previous failure and retest.

- [TikTok transcript lookup and filtered map](link-map.md) — local sources, limitations and regression test.

- [Opt-in tab audio](tab-audio.md) — capture lifecycle, local transcription and verification limits.

- [TikTok provider feasibility](provider-test.md) — offline tests and opt-in live probe.

- 2026-12-24 — [Website transcript lookup and verified map flow](provider-test.md#website-integration--2026-12-24).

- [December 24 transcript error diagnosis and retry](provider-test.md)

- 2026-12-26 — Refreshed [website setup and TikTok import instructions](../README.md). All 15 unit tests passed.

- 2026-12-27 — [Venue matching, branch review and request safeguards](venue-review.md).

- 2026-12-27 — [Local Spring settings and credential exclusions](local-secrets.md).

- 2026-12-27 — [Regional matches and unfamiliar name review](regional-matching.md).

- 2026-12-27 — [Cambodia geocoding and on-device extraction](cambodia-geocoding.md).

- 2026-12-27 — [Batch testing and accuracy scoring](testing-dashboard.md).

- 2026-12-27 — [City-only cafe results and uncertain stops](cafe-matching.md).

- 2026-12-28 — [Automatic map, share links and saved pin verification](link-map-review.md).

- 2026-12-28 — [Live TikTok tests, Khmer speech and false match fixes](full-link-testing.md).
