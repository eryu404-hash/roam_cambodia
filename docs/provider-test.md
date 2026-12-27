# 2026-12-23 · TikTok transcript feasibility

[Support index](Implementation-Support.md)

## Initial investigation
The initial investigation used a standalone probe. See the website integration below for current behavior. TikTok [embed](https://developers.tiktok.com/doc/embed-videos/) returned only player data for the test post. [Display API](https://developers.tiktok.com/doc/tiktok-api-v2-video-query/) requires an authorized user's own videos. [Supadata](https://docs.supadata.ai/get-transcript) is a candidate, not an approved supplier. Review [provider terms](https://supadata.ai/legal/terms) and platform permissions before sending any URL. Khmer quality is unknown.

## Reproduction
From web with Node 24+, set SUPADATA_API_KEY through the local shell or secret manager. Never commit it. For an authorized public post, run this command with its real address.

```sh
node integration/tiktok-provider.mjs 'https://www.tiktok.com/@creator/video/123' native
```

The standalone probe sends a canonical URL without query parameters to Supadata. It prints language, character count and candidate names and coordinates from the six JSON samples. It does not publish transcripts or update the website. Compare names with a human review before trusting matches. Missing catalog entries and recognition errors can both produce zero results.

Native mode requests existing captions. An optional auto argument instead of native permits paid generation when missing. Check [pricing](https://supadata.ai/pricing) first. A 206 means no complete transcript. Check credentials on 401 and limits on 429. On timeout check the provider dashboard before retrying to avoid duplicate charges. To disable, unset the environment variable. No migration.

## Verification
All 14 tests passed via node --test tests/*.mjs including three provider tests in tests/provider.mjs using mocked responses. No API key was configured, so no live Supadata transcript, cost or real pins were verified.

## Local configuration
The standalone Node probe needs an explicit environment file flag. From web run `node --env-file=.env.local integration/tiktok-provider.mjs 'https://www.tiktok.com/@creator/video/123' native` with an authorized URL. Local loading verified without a network call. Keep SUPADATA_API_KEY in web/.env.local with mode 600. The root .gitignore contains .env*. Rotate exposed credentials in the provider dashboard and replace the local value. Restart running processes after a change.

## Website integration · 2026-12-24

In Import, paste a full https://www.tiktok.com/@creator/video/ID link, leave the caption blank and select Find destinations. Manual text overrides retrieval. ImportForm.tsx checks the local transcript directory first. A missing file triggers POST /api/find-places. The Next.js route loads the Spring catalog on port 8080 and uses web/server/transcript.mjs with SUPADATA_API_KEY from web/.env.local. It sends the canonical URL to Supadata in native mode by default. See [regional matching](regional-matching.md) for optional auto speech and name extraction. Matching IDs, evidence labels and short suggestions return to the browser. Requests for the same post share work and successful results are cached in server memory for up to one hour, limited to 100 entries.

Run the local web server on 127.0.0.1 or localhost. If lookup fails, check Spring availability, the server key, provider quota and network. Existing captions are required. A previous lookup failed once and succeeded on retry. The cause remains unknown. Check usage before retrying. Restart Next to clear cached results after catalog changes. To revert to local-only operation remove the provider fallback in ImportForm and the find-places endpoint together.

The production build and 14 unit tests passed. A browser test with the supplied full URL and blank caption opened one candidate, Angkor Wat (អង្គរវត្ត), in a six-place catalog. Street tiles loaded after a delay. Selecting the marker opened the correct details. Completeness and wider Khmer accuracy remain open.

## December 24 · Intermittent lookup error

A full TikTok URL with a blank caption produced a generic failure. Account, quota and catalog checks succeeded. A direct request took 10.4 seconds. The original exception was hidden so timeout remains a hypothesis. web/server/transcript.mjs now allows 60 seconds for initial retrieval and 15 seconds per poll. web/app/api/find-places/route.ts limits the catalog wait to eight seconds and shows distinct timeout, provider, caption and catalog messages. Check the named dependency before retrying. Restart Next after key changes. To restore prior timing change the initial timeout to 15000 and rebuild.

All 15 tests and production build passed. Retrying the unchanged form returned one candidate, Bayon (បាយ័ន), from six samples. The location remains unverified.
