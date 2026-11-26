# Coffee Log review

## A. Astra review fixes

1. Switching catalog entries clears facts that came from the previous listing when the new one omits them. Manual corrections in the form are preserved. When reopening a linked bean, saved facts that differ from the catalog are treated as corrections. Vitest covers clearing and preservation. Mobile Edge verified that saving a dark roast after switching suggestions gives the new brew an 88 °C starting temperature.
2. Restore normalizes UTC timestamps to milliseconds. History sorts brews by parsed time. Tests cover normalization and the Repeat Last Brew link from IndexedDB rows that use mixed timestamp precision.
3. The collector recognizes `وصفة الإسبريسو` and quantities like `١٨٫٥ غ` under an explicit recipe heading. Python tests cover labeled dose and yield. Verification used local fixtures and the checked-in catalog was retained.

## B. Real-use issues

This group contained a placeholder for notes.

## C. Verification

| Check | Result | Evidence |
| --- | --- | --- |
| Dexie versioning and upgrade path | Version 1 was already declared. Added migration instructions and test coverage. | The test opens a populated application v1 database with a test-only v2 declaration. It verifies the new index, timestamp transformation, saved recipes, bean photo, grinder, and preferences. Production remains on v1. See [migration instructions](docs/database-migrations.md) and [database tests](src/db.test.tsx). |
| Corrupt, partial, or wrong-version backup | No issue found. | Mobile Edge displayed the invalid-backup message for all three files and opened no confirmation dialog. IndexedDB contents matched the snapshot before each upload. Vitest covers parser rejections. See [backup tests](src/backup.test.ts) and [Settings](src/screens/settings.tsx). |
| Service worker update | Fixed a stale open-tab issue. | Before the fix, the new worker could take control while the tab continued showing the previous page with no reload prompt. The app now checks while online at startup, on return to a visible tab, on reconnect, and hourly while visible. A worker replacement shows a localized reload action and lets users save their draft first. Mobile Edge verified the transition between two precache revisions, keeping an unsaved draft until the user chose reload and then loading the new page offline with IndexedDB intact. See [update tests](src/pwa-updates.test.ts) and [update handling](src/pwa-updates.ts). |

For the first deployment of this fix, reopen or reload an existing tab once to load the new update UI. These checks used a local production build in Edge. Live hosting and other browsers are outside this verification.

Typecheck, lint, all 44 Vitest tests, all nine Python tests, and the production build passed.

## M1 recheck on 2026-11-26

No issue found in the existing catalog-switch, timestamp, or Arabic recipe regressions. Typecheck, lint, production build, 44 Vitest tests and nine Python tests passed. No issue found in the versioned Dexie upgrade, invalid backup rejection, or replacement-worker handling covered above. The browser observations are from the preceding review. The Arabic placeholder supplied no additional issue to reproduce.
