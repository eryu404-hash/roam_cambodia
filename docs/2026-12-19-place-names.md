# Place names and optional TikTok preview

[Support index](Implementation-Support.md)

The earlier synthetic test returned Vancouver and Bayard. media/speech.py now seeds Whisper with six local names. A rerun via POST /api/analyze recognized Angkor Wat and Bayon but still missed Cambodia. A synthetic shopping sentence returned no catalog names. These two English cases cannot establish Khmer accuracy. The prompt can bias unrelated audio. Remove initial_prompt to compare against the baseline. Review all suggestions.

web/app/catalog.ts adds sample spelling variants, including Kompong Pluk, plus handling of zero-width separators and Khmer spacing in mentions. These are lookup hints, not verified public names. To diagnose a false match, isolate the exact input in web/tests/catalog.mjs, narrow the affected alias and rerun node --test tests/*.mjs. All 11 tests and production build passed.

web/app/ImportForm.tsx loads the [official player](https://developers.tiktok.com/doc/embed-player/) only on request. The URL is built from a numeric post ID, stripping tracking parameters. Short links require opening the original and copying the full URL. The [oEmbed example](https://developers.tiktok.com/doc/embed-videos/) returned embed markup without caption text in this check. No scraping, remote transcription or automatic metadata matching is implemented. If playback is blocked or unavailable, enter text manually. Removing the optional iframe leaves matching intact.

Browser verification on 2026-12-19 used the official sample post 6718335390845095173. The player and video cover appeared after Load TikTok preview. Manually entered “Angkor Vat and Kompong Pluk” returned Angkor Wat and Kampong Phluk. The test did not verify playback or automatic caption extraction.
