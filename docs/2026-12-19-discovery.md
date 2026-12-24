# First working discovery website

[Support index](Implementation-Support.md) · [Run locally](../README.md)

## Implementation

The previous HTML prototype is archived. Next.js now reads GET /api/v1/places through web/next.config.mjs. The API controller in api/src/main/java/roam/Roam.java reads six sample records at startup or queries PostGIS when ROAM_DB_URL is set. Database errors surface instead of silently presenting sample results. This first version has no write endpoint. Use a connection pool and least-privilege credentials before deploying.

web/app/page.tsx manages Home, Explore, Saved and dialog state. catalog.ts searches names and categories locally. Browser storage key roam.saved.v2 holds stable place IDs. It does not import name-based bookmarks from the standalone prototype. Keep the same origin to retain bookmarks. Import now supports [manual captions](2026-12-19-import.md). Me shows guest status. Sign-in, real extraction and sync are pending.

## Diagnosis and recovery

- If cards fail to load, check the API on 8080 and then the Next.js proxy. A Maven offline plugin resolution error blocked spring-boot:run here. Use the tested api/run.sh launcher. If dependencies are missing, omit -o to allow resolution.
- If Explore shows markers and a worker error, check the response for /maplibre/maplibre-gl-worker.mjs. The initial webpack build passed but MapLibre failed to load its worker in the browser. prepare-map.mjs now stages worker assets before dev and build. MapView.tsx specifies the local URL. Rebuild and restart after dependency changes. Map rendering also requires WebGL and access to OpenStreetMap raster tiles. The place list works independently.
- For missing saves check the browser profile, port and storage access. Avoid clearing user storage. For PostGIS issues retain the volume, check logs and restart without ROAM_DB_URL for sample mode. Use docs/Roam-Mobile.html to compare the archived design without running a server.

## Verification

Five Node tests passed. The Next.js production build and TypeScript check passed. The API matched all six sample records. The offline launcher also served them on a separate test port. Browser tests saved Angkor Wat, reloaded, confirmed it in Saved and removed the test bookmark. The Phnom Kulen marker opened its details. Docker Compose configuration validated. Docker was stopped, so live PostGIS initialization and reads remain unverified.

After staging the worker, its URL returned HTTP 200 and the worker error stopped. The browser displayed all six markers but the background remained blank during the check. A direct sample tile request returned HTTP 200, which does not verify browser rendering. Check tile requests, WebGL and worker loading separately. A nine-second source check and a direct OpenStreetMap link provide fallback access. Verify actual street imagery on the target device before relying on the map.
