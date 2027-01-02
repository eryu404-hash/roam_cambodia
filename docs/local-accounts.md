# Local accounts and private places

[Support index](Implementation-Support.md)

## Status and setup

This is a loopback-only beta. Start both processes using the [README](../README.md). In Me, choose New here? Create account, enter an email and a unique 12–128 character password. Save a place using the heart, then sign out and sign back in. Guest saves and [corrections](private-corrections.md) stay in browser storage and are never automatically copied. Account favorites and corrections reload after sign-in. Refresh account retrieves edits from another session. There is no email verification, reset flow, device sync service or public deployment. Email is a local identifier, not proof of ownership.

## Storage and boundaries

The Spring launcher sets a private file creation mask. Without ROAM_DB_URL, the featured catalog remains JSON and accounts use file-backed H2 under api/.roam-data relative to the launcher. Keep the ignored directory private. Its contents are not encrypted by the app. With ROAM_DB_URL and ROAM_DB_PASSWORD set, the API uses the configured PostgreSQL database for both features. PostGIS is used for the catalog. Switching modes selects a separate store without migrating records. No Docker service is needed for H2.

api/src/main/resources/accounts.sql creates roam_account and roam_entry if absent on first account access. The database user needs schema creation rights for initialization. Existing tables are left intact. [Import history](import-history.md) keeps the latest 20 signed-in link lookups. Entries use the session owner plus a prefixed place or video ID as their key. Corrections contain ordered place IDs only. No transcripts, URLs or guest history are sent to the account endpoint. Do not use local development database permissions on a public server.

web/app/Account.tsx manages profile state. page.tsx, ImportForm.tsx and StopReview.tsx select the appropriate store. web/app/api/v1/account/route.ts enforces a matching local origin, JSON and an 8 KiB limit, then forwards only the account cookie to the fixed loopback Spring endpoint. Accounts.java uses parameterized SQL, session-derived ownership, random per-account salts and PBKDF2-HMAC-SHA256 with 600,000 iterations. The local process permits 12 authentication attempts per minute across users. Session cookies are HttpOnly, SameSite Strict and scoped to the account path. Sessions expire after 30 minutes idle and are invalidated on logout or API restart. Use a single trusted Mac. Production requires HTTPS, Secure cookies, verified identity and recovery, persistent shared abuse limits and a separate security review.

## Diagnosis and recovery

For 401 sign in again. For 403 use the same local hostname and reload after switching accounts. For 429 wait a minute. For 503 check the API, writable data directory, schema permissions and database configuration. Avoid logging passwords, cookies or full database errors. A second API process cannot share an open H2 file. Stop the API before copying the whole H2 directory for a protected backup. Back up PostgreSQL independently. To roll back, stop writes, preserve the account database, and restore the previous app version. Never delete a volume to fix a missing profile. Check the selected database first.

## Verification

The isolated account test creates synthetic users. Use only a disposable Spring instance on port 8080, launched from a temporary working directory with the compiled classpath and no ROAM_DB_URL, or an isolated PostgreSQL database. Run the built web app on 127.0.0.1 port 3407. From web run `ROAM_TEST_DB=isolated node integration/accounts.mjs`. Never point this test at a personal database.

Verified registration, duplicate handling, invalid login, origin and input rejection, cookie flags, logout, private save/remove and review/forget behavior, and cross-account rejection. Restarting Spring on the same H2 file retained a favorite and rejected the old cookie. A React DOM simulation with the real account API and simulated map and transcript verified guest separation, login, logout and correction recall. PostgreSQL checks used temporary PGlite with PostGIS and a JDBC socket. The second write initially returned SQL state 42P05 because the single-session test bridge reused a prepared statement name. Using preferQueryMode=simple on the test connection resolved this. No change to normal JDBC settings. Native Docker and visual browser checks remain unverified. Production web build, TypeScript, 53 existing web tests and local request guards passed.
