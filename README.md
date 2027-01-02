# Roam Cambodia

Roam is a mobile-first local beta for discovering Cambodian destinations from TikTok videos. Start with a link or a Khmer or English caption, check the suggested map pins, then save stops or explore nearby places. Coordinates are approximate. Verify the location before traveling.

**On this Mac** the current beta uses [port 3408](http://127.0.0.1:3408) and the [testing dashboard](http://127.0.0.1:3408/testing). The default development port is 3000. Guest saves are separate for each browser origin.

## What you can do

| Goal | How it works |
| --- | --- |
| Try Roam without an API key | Open Import, enter “Angkor Wat and ភ្នំគូលែន” as a caption and select Find destinations. Review the two stops on the map. |
| Save places | Use the heart as a guest or register under Me. [Account saves](docs/local-accounts.md) and guest saves stay separate. Email verification and password reset are pending. |
| Reopen a result | Under Me → [Import History](docs/import-history.md), signed-in travelers can reopen their latest 20 distinct successful TikTok lookups without requesting another transcript. Removing history preserves favorites and corrections. |
| Fix a pin | Under [Correct stops](docs/private-corrections.md), remove wrong pins, add missed stops and remember the result for this video. A saved correction takes priority on replay. |
| Suggest a spelling | Submit a public alternate name separately for [operator review](docs/reviewed-discovery.md). Private corrections are never automatically shared. Approved spellings produce suggestions that still need confirmation. |
| Explore nearby | Open a place and filter by food, cafés or sights. Up to six recommendations are ranked by straight-line distance within 5 km. Road travel times are unavailable. |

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

Open [Roam](http://127.0.0.1:3000). Stop each process with Ctrl+C. Run `npm run build` in web with the development server stopped to verify a production build. The web app proxies the places and account endpoints to port 8080. The default catalog starts with `api/src/main/resources/places.json`. Spring stores local accounts, favorites, video corrections and history in H2 under `api/.roam-data/`. Docker is optional.

### Run the built beta on port 3408

Keep the API running. Stop any Next.js process using this checkout before building. From the project root, after installing dependencies, run the following in a second terminal.

```sh
cd web
npm run build
npm run start -- --port 3408
```

If port 8080 is occupied, launch Spring with `SERVER_PORT=18081 ./api/run.sh` and set `export ROAM_API_PORT=18081` in the web terminal before both build and start. Keep both services local. See [account setup and recovery](docs/local-accounts.md) before changing storage or ports.

## Find places from a TikTok link

Set `SUPADATA_API_KEY` in `web/.env.local` and restart Next.js. In Import, paste a full TikTok post URL, leave the caption blank and select **Find destinations**. Roam attempts to expand short share links. It checks for a saved correction, then an approved local transcript, then existing captions through Supadata. A manual caption overrides link lookup. Provider lookups can consume credits. Matching uses English names, Khmer names and aliases for six sample destinations plus [1,534 local OpenStreetMap records](docs/regional-matching.md), [4,951 additional OpenStreetMap records](docs/full-link-testing.md), three curated venues and [1,229 GeoNames records with optional macOS name detection](docs/cambodia-geocoding.md). Choose a location for duplicate names before mapping. Review unfamiliar names before opening an external map search. Select a suggested pin to review its details.

Browser tests matched Angkor Wat and Bayon in two different posts. Videos without usable captions can use the manual caption or local video workflow. For provider errors and reproduction steps see the [transcript support notes](docs/provider-test.md).

## Optional PostGIS

Start Docker Desktop with Linux amd64 support. Set ROAM_DB_PASSWORD in the shell to a new development-only password. Do not commit it. Stop the API and run from the project root.

```sh
docker compose up -d
docker compose logs db
# Once initial setup completes and PostgreSQL is ready
ROAM_DB_URL=jdbc:postgresql://127.0.0.1:5433/roam ./api/run.sh
```

The password must be exported for both commands. The database is local development only. First startup loads init.sql and the same JSON into a named volume. Editing the seed does not update existing volumes. Stop with `docker compose down` to retain data. Restart the API without `ROAM_DB_URL` to return to JSON and H2. Switching backends does not migrate accounts or saves. Back up the store before making changes.

## Verification and remaining work

The latest local run passed 58 web tests. Run `npm test` from `web/` to repeat them. The production build and synthetic spelling approval and revocation checks also passed. Account integration tests require an [isolated database](docs/local-accounts.md#verification).

Two of the planned 20 TikTok links returned candidates. The remaining 18 and independent accuracy checks are pending. Record expected stops before looking at results. The dashboard separates missed names, wrong coordinates among reviewed pins, unverified pins and P90 lookup time. See [measurement limits](docs/testing-dashboard.md#coordinate-review-and-beta-checks).

The beta still needs real Khmer speech evaluation, visual map checks, native Docker/PostGIS verification and a production security review. Public hosting, email recovery and itinerary planning remain future work.

## Support

See [implementation history](docs/Implementation-Support.md), [first working slice](docs/2026-12-19-discovery.md) and [documentation template](docs/Change-Template.md). Archived HTML files are standalone prototypes.

For optional local video analysis, see [setup and troubleshooting](docs/2026-12-19-local-video.md).

## Test TikTok destination accuracy

Open [the local testing dashboard](http://127.0.0.1:3000/testing) from Me. Try demo uses no credits. See [batch format and scoring](docs/testing-dashboard.md) before running real links.

See [map and suggestion review](docs/link-map-review.md). Batch testing still requires full post links.

See [Khmer local speech setup and live test results](docs/full-link-testing.md). The Khmer selector applies to local clips and tab audio only.
