# Private import history

[Support index](Implementation-Support.md)

## Use and scope

Sign in under Me and run a TikTok link lookup with the caption field blank. Open Me → Import History → Reopen map. Only new, successful account lookups are recorded, including results with no stops. Guest activity, manual text, uploaded media, testing batches and failed requests are excluded. Opening a map does not request another transcript. Map tiles may still load over the network.

The newest 20 distinct videos per account are kept. Recording a repeated lookup replaces the earlier result. History stores a numeric video ID, time, and ordered catalog IDs with match-type flags. No transcript, media, creator, full URL, coordinates or search terms are retained. Saved corrections take precedence, including intentional empty lists. Inferred places stay tentative and ambiguous branches still require review. Remove → Confirm removal deletes the history entry only. It leaves corrections and favorites in place.

## Implementation and recovery

web/app/page.tsx records successful automatic lookups. Account.tsx loads the session profile and ImportHistory.tsx uses history.ts to restore catalog entries. Accounts.java stores h: keys separately from favorites and corrections in roam_entry. Writes require the matching session owner and accept up to 100 distinct references within the 8 KiB request cap. Older history is pruned in the same transaction. No schema or dependency change is required beyond [local accounts](local-accounts.md). Deletion and eviction cannot be undone through the app.

If an item is missing, check sign-in, account errors and Refresh account. A missing catalog reference disables replay to avoid choosing a remaining branch automatically. A new lookup may use provider credits. Back up the database before rolling back. Older account code can misinterpret h: keys as corrections, so retain the new profile key filter during rollback.

## Local ports and verification

web/server/api-origin.mjs defaults to loopback port 8080 for Next rewrites and API requests. For an alternate Spring port, set SERVER_PORT for Spring and the same ROAM_API_PORT at both web build and start. Only a numeric TCP port is accepted. When the original servers could not restart, the updated local beta used API port 18081 and web port 3408. Use only the new tab. Local cookies can be shared between ports but guest storage is specific to the web origin. Rebuild without overrides when returning to the default setup.

56 web tests, TypeScript, production build and isolated H2 integration passed. web/integration/accounts.mjs verifies deduplication, retention, isolation, deletion and preservation of unrelated data. A React DOM simulation with the real test API and synthetic transcript verified re-login, replay without a second transcript request and removal. Map rendering, live TikTok posts and PostgreSQL history were not retested.
