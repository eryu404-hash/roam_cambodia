# Roam Cambodia mobile discovery

## Approaches
Mobile-first was selected because travelers may be using one hand while moving between a video and a map. Desktop-first would provide more space for comparing routes. Designing both independently now would require reviewing each flow twice.

## Selected guest-first flow
Open Home without signing in. Search by Khmer or English place name or filter by category. Tap a card to open its details in a bottom sheet. Save with the heart, then open Saved. Explore shows the same places on an illustrative map. Me opens login with a registration option.

## Scope
The prototype uses six sample destinations. Import demonstrates a preset match. Guests can browse, import a sample and save without an account. Saved places persist in browser storage until cleared, with a session-only fallback. Saved offers optional sign-in for cross-device sync. Authentication and sync are simulated. The production site should preserve guest choices when signing in and ask before publishing any place. Desktop can expand the map and results into adjacent columns. Native apps and real video processing are outside this design review.

## Decision for review
Should Import occupy the central navigation slot before live video processing is ready, or should it be a secondary action on Home?
