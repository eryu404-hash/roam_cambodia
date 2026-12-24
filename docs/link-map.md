# TikTok links to candidate map pins

[Support](Implementation-Support.md)

web/app/ImportForm.tsx extracts the numeric ID from a full TikTok player URL. When text is empty, Find destinations calls web/app/api/transcript/route.ts. The route reads media/approved/ID.txt in UTF-8. Only add material authorized for public display. Anyone with the ID can retrieve the full text. Never put personal uploads here. Files are excluded from Git. Remove the file to withdraw the local lookup.

This is a local catalog lookup, not speech retrieval from TikTok. Short links require expansion. Manual text takes precedence. web/app/catalog.ts matches names and aliases, then web/app/page.tsx filters Explore to candidate places. Show all places clears the filter. Coordinates are approximate. Missing local transcripts return 404 and trigger [Supadata lookup](provider-test.md) in the website. Malformed IDs return 400. Do not infer destinations from URL search terms. Use authorized local analysis when no transcript exists.

With both services running, run node integration/link-map.mjs from web. It creates an exclusive synthetic ID file, checks English and Khmer names, deduplication and numeric coordinates, then removes its file and checks missing and invalid IDs. The integration test and 11 unit tests passed. The real test post had no local transcript. The test verifies map inputs, not rendering. Live street tiles and detection accuracy remain open.
