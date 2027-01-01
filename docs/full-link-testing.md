# 2026-12-28 — Khmer speech, multi-stop matching and live link tests

[Support index](Implementation-Support.md)

## Purpose and status

The local prototype resolves TikTok links using existing captions by default. The Khmer speech selector only affects authorized local clips and tab audio. It does not replace the provider transcript for a pasted URL. No account or database migration is needed.

## Implementation and setup

Follow [setup](../README.md). Run media/setup.sh with Python 3.11 and FFmpeg for local speech. The script verifies downloads and media/convert_khmer.py converts [Whisper Small Khmer v2](https://huggingface.co/seanghay/whisper-small-khmer-v2) weights into a local FP16 model using the multilingual Small layout. Allow approximately 2 GB during setup. media/speech.py uses Small or Tiny for automatic language detection. Select Khmer in ImportForm or TabAudio to request the Khmer model through api/analyze. Missing weights or a timeout can yield a speech warning. Check the model files and rerun setup. Never commit weights, recordings or secrets.

The [additional index](../web/app/extra-places.json) includes 4,951 filtered records © OpenStreetMap contributors under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). The Cambodia Overpass snapshot from 2026-12-27 UTC includes named amenities, tourism and historic sites. To regenerate from an equivalent center-and-tags export, run python3 server/build-extra-places.py /path/to/export.json from web. Review changed labels and IDs before rebuilding. app/extended.ts feeds the import, find-places route and testing dashboard.

app/catalog.ts orders matches by first mention and uses local context to distinguish distant branches. The restaurant candidate uses [Wanderlog](https://wanderlog.com/place/details/8336417/ផ្ទះក្បឿងសៀមរាប). MapView and page.tsx mark inferred pins amber and allow removal. The two [cafe case](cafe-matching.md) suggestions can now appear as inferred pins when multiple clues agree. The inference rules were tuned on that example. They do not verify the depicted location.

## Reproduction and diagnosis

A fresh three-post run matched អរគុណ to a Phnom Penh restaurant, even during a Siem Reap tour. Common Khmer words, nested name fragments, closely overlapping map records and businesses sharing landmark names inflated results. For a regression check use a caption containing សូមអរគុណ and ធម្មជាតិ without business context. Neither should produce a pin. The matcher now requires context for generic terms, limits sentence-like hints and coalesces close duplicates. Map review and app/testing/score.ts group the same spoken Khmer name even when English labels differ. Branch choices remain unpinned until selected.

## Verification

After rebuilding and restarting Next, three live provider lookups returned HTTP 200. Browser imports then reused those results.

| Case | Fresh lookup | Observed behavior |
| --- | --- | --- |
| Temple tour | 6.9 s | Siem Reap, Angkor Wat and Koh Ker. Two Preah Khan candidates stayed unpinned until one was selected. |
| Bayon tour | 5.2 s | Seven pins including Srah Srang, Angkor Thom and Bayon. Phnom Bakheng and Bakheng Hill remain separate and may represent one travel stop. |
| Food tour | 4.9 s | Kyoto Matcha House matched directly. Matcha Atelier and Ptes Kbeung were inferred. Removing URL tracking preserved results. |

Opened the cafe pin, saved it, reloaded, checked Saved and removed the temporary save. No other saves changed. The production build, 35 unit tests, web/integration/link-map.mjs, request-guards.mjs, cambodia.mjs with Apple tags, and media/smoke.mjs passed. Unavailable provider captions and short redirects used mocked responses. No independent video annotations were supplied, so lookup success does not measure precision or recall.

Earlier local speech checks found nine target place mentions in six [OpenSLR Khmer examples](https://huggingface.co/datasets/djsamseng/openslr-khmer-tts-asr) using Khmer mode. These are small development samples with possible training overlap. They are not an independent accuracy benchmark.

## Recovery

If stale results persist, export dashboard data, restart Next to clear the process cache and reload the browser. To roll back, restore the matcher, data, scoring and UI together. Keep private saved IDs in browser storage. Data rollback may temporarily hide newer saves.
