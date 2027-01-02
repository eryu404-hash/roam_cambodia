# Private video corrections

[Support index](Implementation-Support.md)

A single incorrect pin previously reappeared on every import. After a successful TikTok lookup, open **Correct stops** on the results screen. Remove an incorrect location, search the local catalog in English or Khmer and add the correct branch by coordinates. Review the complete list, including any inferred matches. Use **Remember these stops** to replace this video's list, or **Remember no stops** for an empty list. Edits without this step are temporary. Favorites are independent.

Signed-in users read and write [account reviews](local-accounts.md) separately. For guests, ImportForm.tsx checks browser storage by numeric TikTok video ID after share-link expansion and before caption or provider requests. StopReview.tsx saves an ordered list of catalog IDs under roam.review.v1 plus the video ID. corrections.ts rejects invalid, stale and duplicate entries. Missing or unavailable storage falls back to normal lookup, which can use credits. Reopen the link, select **Forget review**, then import again to restore automated results. Clearing site data also clears reviews and favorites. This data is visible to anyone sharing the browser profile. It contains no transcripts, full URLs or credentials. No cross-device sync, global alias training or publishing occurs. Manual captions override lookup. The testing dashboard bypasses corrections.

In web/app/catalog.ts a shopping reference such as “a diamond ring” previously moved a later Diamond Hotel match ahead of Bayon. The matcher now uses English lodging cues for the position of single-word OpenStreetMap hotels. Test with “A diamond ring then Bayon then Diamond Hotel”. Check that Bayon appears first.

No migration or new runtime dependencies. Run the web tests and type check, then build. All 53 tests passed. A temporary React DOM simulation with mocked transcript, catalog and map verified removing Angkor Wat, adding Bayon, remembering, reopening a tracking variant with no second transcript call, forgetting and reimporting. Chrome launch failed on this host, so mobile layout and live provider accuracy remain unverified.
