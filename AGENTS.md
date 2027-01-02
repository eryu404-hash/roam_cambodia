---
title: Cambodia Travel Discovery Agent Guide
date: 2026-12-16
tags: [codex, cambodia, travel, system-design]
aliases: [Cambodia Travel Discovery Platform, Cambodia Travel Discovery - Project Memory]
status: local-beta
---

# Cambodia Travel Discovery

> [!summary] Discover → Locate → Plan
> Help travelers go from “Where is that place in the video?” to “I know where it is, what else is nearby, and how to fit it into my trip.”

Start in **Siem Reap, Cambodia**, with Khmer and English support. Serve domestic and international travelers, including independent and motorcycle travelers. Expand to other provinces and eventually Southeast Asia if local demand supports it.

## Instructions for agents

- Apply this guide only to the Cambodia Travel Discovery project. Check the latest user request and any existing implementation before choosing work.
- Treat the product vision as context. Keep architecture proposals and unchecked tasks open until the user adopts them. Confirm what is implemented from the code and tests.
- Preserve Khmer and English place names and source evidence. Flag uncertain matches and keep private submissions out of public listings.
- When resuming design work, start with [[#Where to resume]]. Record confirmed decisions, test results and remaining questions separately when updating this guide.

## What the traveler can do

1. **Discover from a video.** Paste a TikTok, Facebook or Instagram link. Where permitted, use captions, hashtags, speech and visible text to identify one or more places. Offer manual text or an authorized upload when the link alone is insufficient.
2. **Locate and save.** Show candidate pins and supporting clues. Ask the traveler to resolve ambiguous matches, such as two branches of the same café. Save confirmed places into private trip collections.
3. **Explore without a link.** Someone who knows Angkor Wat can find lesser-known restaurants, waterfalls, campsites and local experiences by area, category, interests and travel time.
4. **Plan a realistic trip.** For example, a traveler leaving Phnom Penh by motorcycle wants three days and two nights in Siem Reap for $150, with nature, food and photography. Build each day around road travel times, visit lengths, opening hours and budget. Flag missing information.

## How the destination database grows

A video can mention many places, and a place can appear in many videos. Keep extracted mentions separate from verified destinations. Store Khmer and English names, spelling variants, coordinates, categories, sources, permissions and the last verification date. Check for duplicates before adding a place.

**Proposed policy, still open.** Give the traveler a private result first. Only eligible destination facts enter review for public discovery. A personal confirmation alone should never publish a place or expose a private collection.

## Technology and system design

The planned stack includes Next.js, Spring Boot, PostgreSQL with PostGIS, MapLibre, OpenStreetMap, FFmpeg, Whisper and the TikTok API.

The following architecture is a proposal for the first version.

- **Next.js and MapLibre** handle search, map pins, collections and trip views. Choose a tile provider and geocoder separately.
- **Spring Boot** owns accounts, imports, destinations, moderation and trips in one modular application.
- **PostgreSQL and PostGIS** store verified places, candidate matches, aliases and background jobs. Start with a database queue. Introduce dedicated messaging or caching if measurements justify it.
- **Python worker** processes authorized media asynchronously with FFmpeg, Whisper and OCR. Return candidate names and evidence for matching. Retrying a job must not duplicate places.
- **Later planning engine** uses road routing and scheduling constraints to check itineraries. AI can explain the result.

## Where to resume

> [!question] Can travelers reliably locate an unfamiliar place from a real Siem Reap post?
> Test the complete journey before committing to the full itinerary engine.

- [ ] Build a small verified Khmer–English destination list and a set of creator-approved clips with known locations.
- [ ] Test what a pasted link alone provides. Track authorized uploads and manual text separately.
- [ ] Measure correct matches, wrong pins, unresolved cases, processing time and cost. Include mixed-language clips, noisy audio and similar place names.
- [ ] Watch travelers try to find, confirm and save a place. Check whether nearby suggestions help them plan another stop.
- [ ] Decide how private results can contribute to public listings and who verifies corrections.

Arbitrary TikTok video access, Khmer recognition quality, data licensing, demand and willingness to pay remain unvalidated. Possible revenue sources include premium planning, booking commissions, labeled sponsorships and creator tools.

Based on the product concept draft v0.1 and the December 16, 2026 design discussion. Architecture and MVP suggestions remain proposals.

## Confirmed UX decisions

Design mobile-first for a responsive website and a future mobile app. Use guest-first discovery, imports and local saves. The running app supports registration, sign-in and sign-out under Me. Guest saves stay in the browser. Signed-in favorites, corrections and history use the local API. Cross-device service, email verification and password recovery remain pending. The archived HTML prototype simulates accounts.

## Implementation documentation policy — 2026-12-19

For every feature, configuration change, migration, refactor and bug fix, create or update a Markdown note in the same change. Start at docs/Implementation-Support.md and link new notes from its change history. Use docs/Change-Template.md. Keep notes near the code if the project moves to a repository, and carry this policy and index with it.

Record the reason, approach and tradeoffs, files and entry points, dependencies, data flow, setup, expected behavior, failure symptoms, diagnosis, safe recovery and verification results. For bugs include reproduction steps, confirmed cause or remaining uncertainty, fix and regression check. Distinguish shipped behavior, prototypes and proposals. Update stale instructions and verify links before finishing. Exclude credentials, private media and personal data.

## Current implementation

Start with [README](README.md) and the [support index](docs/Implementation-Support.md). This local beta uses Next.js and Spring Boot. The default web and API ports are 3000 and 8080. The current built beta uses web port 3408. Treat dated notes below as historical snapshots.

- [Accounts](docs/local-accounts.md) use embedded H2 by default. PostgreSQL with PostGIS is optional. Preserve guest and account separation. Never use the personal database for integration tests.
- [Import history](docs/import-history.md) retains up to 20 distinct successful TikTok lookups per signed-in account. [Private corrections](docs/private-corrections.md) take priority over raw results. Neither history removal nor a review should change favorites.
- [Spelling review and nearby discovery](docs/reviewed-discovery.md) support opt-in public aliases and up to six nearby places within 5 km. Never approve personal information or promote inferred matches to verified pins. Distances are straight-line estimates.
- Import supports full TikTok links and attempts short-link expansion. Manual captions override lookup. [Local media analysis](docs/2026-12-19-local-video.md) uses FFmpeg, OCR and experimental speech recognition. Keep private media, provider credentials, account databases, review queues and test exports outside Git.

## Verification and next checks

The latest run passed 58 web tests. Production build and synthetic moderation checks passed. The account tests used isolated H2 and a temporary PostgreSQL-compatible test environment. Native Docker/PostGIS and visual checks remain open.

Two links in the planned 20-video evaluation returned candidates. Wait for the remaining 18 approved links and verified labels. Use the [testing dashboard](docs/testing-dashboard.md) to track missed stops, wrong and unverified pins, failures and processing time separately. Keep historical smoke tests distinct from the labeled evaluation. Check Khmer speech against independent transcripts. Oracle Cloud and n8n remain paused.

## Historical handoff notes

Full TikTok URLs now check operator-approved transcripts by ID. See docs/link-map.md. Missing local transcripts trigger Supadata native caption lookup.

Optional desktop tab-audio workflow added under TikTok preview. See docs/tab-audio.md. Live browser capture still requires user testing.

2026-12-24 · See docs/provider-test.md. Browser link-only test returned Angkor Wat with a working pin and street tiles. Six-place sample catalog. Wider accuracy and commercial permission review pending.

2026-12-26 · The second live TikTok test matched Bayon. The provider timeout and error-handling regression checks are documented in docs/provider-test.md. All 15 unit tests passed.

2026-12-27 · [Venue matching and security](docs/venue-review.md) covers 959 additional OSM records for import. Keep services local. Interactive branch review and live accuracy checks remain open.

2026-12-27 · [Local credentials](docs/local-secrets.md) stay out of Git. Keep shared Spring properties free of secrets.

2026-12-27 · [Regional destination review](docs/regional-matching.md) covers 1,540 records and optional extraction settings. Browser branch selection passed. Live model and generated speech checks remain open.

2026-12-27 · [Cambodia geocoding](docs/cambodia-geocoding.md) adds 1,229 records. Local Apple tagging passed the English fixture. Live Khmer evaluation remains open.

2026-12-27 · [Testing dashboard](docs/testing-dashboard.md) scores names, excluding failures and blank expectations. Synthetic fixtures passed. Real video results remain unmeasured.

2026-12-27 · [Cafe matching](docs/cafe-matching.md) distinguishes a named venue from city context. Treat possible speech corrections as unconfirmed.

2026-12-28 · [Link-to-map review](docs/link-map-review.md) passed a real full-link import, pin details and save after reload. Short links have mocked redirect tests only.

2026-12-28 · [Three live links and Khmer matching](docs/full-link-testing.md) passed functional checks. Two Bakheng locations may describe one stop. No independent accuracy score.
