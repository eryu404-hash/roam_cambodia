# Reviewed spellings and nearby discovery

[Support index](Implementation-Support.md)

## Local beta

In a TikTok result, expand Correct stops and choose Suggest a public place spelling. Pick a known stop, enter only an alternate public name and submit. Saving a private correction alone does not submit anything. The separate request sends only an alias and a catalog ID, without cookies. The local operator must confirm that the spelling is public, accurate and unambiguous. No training, automatic publication or public moderation interface is involved.

From web, use these commands with one reviewer at a time. Replace TOKEN with the identifier in the list. Choose the relevant action only.

```sh
node server/review-spellings.mjs list
node server/review-spellings.mjs approve TOKEN
node server/review-spellings.mjs reject TOKEN
node server/review-spellings.mjs revoke TOKEN
```

Reject deletes a pending entry. Revoke deletes an approved entry. The operator should reject personal details and uncertain aliases immediately. These commands access web/.roam-data/spellings, a local ignored directory. Protect the folder and keep its contents out of Git and support reports. The queue is shared across accounts on this installation. It has a 500-file limit. Submissions are limited to ten attempts per minute per process. This is a local pilot, without production moderator roles or distributed locking.

## Data flow and recovery

SpellingSuggestion.tsx sends to app/api/spellings/route.ts. server/spellings.mjs validates allowed fields and catalog membership and stores a deduplicated proposal. The reviewer command checks conflicting names. Only approved literal matches in provider or approved local transcripts become canonical name hints. ImportForm.tsx and page.tsx keep hints unpinned until confirmation. A duplicated canonical name may need external map review. Manual captions, existing history and personal reviews bypass this lookup. If a hint persists after revocation, the provider result may remain cached for up to one hour. Restart the web process to clear its in-memory cache. No database migration, new credentials or paid lookup is needed for review.

## Nearby places

Open a destination to see up to six results within 5 km. NearbyPanel.tsx and nearby.ts rank catalog entries by straight-line distance, exclude the source and suppress same-name entries within 100 metres. Food, cafés and sights are separate filters. Distances use approximate coordinates. They do not represent road access or travel times. The back button returns to the previous place. If a category is empty, try All and review the catalog data. No new location permission, provider or routing service is used.

## Verification

From web, TypeScript, 58 tests and the production build passed. Running node integration/spellings.mjs against the local app at port 3408 verified cross-origin and extra-field rejection and the full pending, approved and revoked sequence. The synthetic caption and proposal were removed. The Angkor Wat catalog check returned results in all three categories. No real TikTok videos or visual browser checks were used. To roll back, revert the discovery commit and preserve the ignored queue separately.
