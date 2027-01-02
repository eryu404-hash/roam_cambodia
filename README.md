# Roam Cambodia

Mobile-first, guest-first discovery for Siem Reap. This first working slice includes a Next.js frontend and a Spring Boot API with [local accounts](docs/local-accounts.md). Sample coordinates are approximate and unverified. Do not navigate by them.

## Local setup

Use Java 21+, Maven 3.9+, Node 24+ and npm. From the project root, start the API in one terminal.

```sh
./api/run.sh
```

Use `./api/run.sh -o` with a populated Maven cache. The launcher builds a runtime classpath and starts Spring directly. Check [the places endpoint](http://127.0.0.1:8080/api/v1/places). Then start the web client in a second terminal.

```sh
cd web
npm ci
npm test
npm run dev
```

Open [Roam](http://127.0.0.1:3000). Stop each process with Ctrl+C. Run `npm run build` in web with the development server stopped to verify a production build. The web app proxies the places and account endpoints to port 8080. The default source is api/src/main/resources/places.json.

## Find places from a TikTok link

Set `SUPADATA_API_KEY` in `web/.env.local` and restart Next.js. In Import, paste a full TikTok post URL, leave the caption blank and select **Find destinations**. Roam checks for an approved local transcript first, then requests existing captions through Supadata. Provider lookups can consume credits. Matching uses English names, Khmer names and aliases for six sample destinations plus [1,534 local OpenStreetMap records](docs/regional-matching.md), [4,951 additional OpenStreetMap records](docs/full-link-testing.md), three curated venues and [1,229 GeoNames records with optional macOS name detection](docs/cambodia-geocoding.md). Choose a location for duplicate names before mapping. Review unfamiliar names before opening an external map search. Select a suggested pin to review its details.

Browser tests matched Angkor Wat and Bayon in two different posts. Videos without usable captions can use the manual caption or local video workflow. For provider errors and reproduction steps see the [transcript support notes](docs/provider-test.md).

## Optional PostGIS

Start Docker Desktop with Linux amd64 support. Set ROAM_DB_PASSWORD in the shell to a new development-only password. Do not commit it. Stop the API and run from the project root.

```sh
docker compose up -d
docker compose logs db
# Once initial setup completes and PostgreSQL is ready
ROAM_DB_URL=jdbc:postgresql://127.0.0.1:5433/roam ./api/run.sh
```

The password must be exported for both commands. The database is local development only. First startup loads init.sql and the same JSON into a named volume. Editing the seed does not update existing volumes. Stop with `docker compose down` to retain data. Restart the API without ROAM_DB_URL to go back to samples.

## Support

See [implementation history](docs/Implementation-Support.md), [first working slice](docs/2026-12-19-discovery.md) and [documentation template](docs/Change-Template.md). Archived HTML files are standalone prototypes.

For optional local video analysis, see [setup and troubleshooting](docs/2026-12-19-local-video.md).

## Test TikTok destination accuracy

Open [the local testing dashboard](http://127.0.0.1:3000/testing) from Me. Try demo uses no credits. See [batch format and scoring](docs/testing-dashboard.md) before running real links.

The main Import form accepts full TikTok posts and attempts to resolve TikTok share links. See [map and suggestion review](docs/link-map-review.md). Batch testing still requires full post links.

See [Khmer local speech setup and live test results](docs/full-link-testing.md). The Khmer selector applies to local clips and tab audio only.
