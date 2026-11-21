# Coffee Log project specification

Coffee Log is a mobile-first Arabic coffee journal for daily V60 and espresso brewing. It is an installable PWA with IndexedDB persistence and JSON backup and restore. It is a static Vite app with no backend.

## Phase 1 — Local coffee journal

1. Establish repository documentation, tooling, tests, a lockfile, and Git milestones.
2. Implement beans and grinder collections. A bean records name, origin, region, variety, process, roast level, optional body and roaster, bag flavor tags, optional bag photo, and either a quick freshness category or roast date. Prefill a short, editable grinder list. Custom grinders and free-text settings accommodate different scales.
3. Implement V60 and espresso entry. Each brew stores the bean, grinder, and a snapshot of the grind setting. V60 starts at 20 g, supports hot and iced, editable water, ice and pours, temperature, time, and notes. Espresso starts at 18 g in and 36 g out, supports a live ratio and manual yield, and warns softly about times outside 27–35 seconds. Both show an editable roast-based temperature suggestion.
4. Put bilingual flavor chips in grouped, tap-friendly sections. Both methods support notes and a 1–5 star rating. List saved brews in history, filter by bean, method, and exact rating, and support viewing, editing, and repeating a brew.
5. Provide collection, history, new-brew, and settings screens with Arabic RTL by default, English fallback, and system, light, and dark themes. Export and restore the complete local database, including photos and UI preferences.
6. Verify offline app loading, persistence, and core flows. Document run and deployment steps for Netlify and Vercel, and prepare a tool-agnostic handoff with a separate, review-only Claude Code migration note.

## Phase 2 — Individual brewing tools

- Generate a factual reference snapshot from public [Modern Supply](https://modernsupply.com.sa/) and [WTR](https://wtr.sa/ar) listings in a separate Python task. Check store terms and robots rules first. The app reads only the local JSON asset.
- Offer roaster, bean name, and origin autocomplete in the bean form. Fill fields from the selected listing, clear stale catalog facts when switching listings, and preserve manual fact edits.
- Show the selected bean's rated personal recipes in the brew form. Show attributed roaster measurements when the selected listing provides them.
- Add Repeat Last Brew and Compare Two Brews to history. Leave brewing timers and recipe sharing for a later milestone.

## Phase 3 — Trends and community

- Plan personal brewing stats and trend views, with metrics and consent agreed before implementation.
- Evaluate community features separately once privacy, moderation, and sharing behavior have been defined. Decide then whether a backend is justified.

## Data models

Persist these shapes in `src/models.ts`. IDs are strings and timestamps are ISO UTC. Roast dates are local calendar dates in `YYYY-MM-DD` form.

| Record | Fields |
| --- | --- |
| Bean | ID, name, origin, region, variety, process, light/medium/dark roast, optional body, optional roaster and reference source URL, bag flavor tag IDs, optional image data URL, quick category or precise roast date, created and updated timestamps |
| Grinder | ID, name, free-text default setting, created and updated timestamps |
| Brew | ID, brewed timestamp, updated timestamp, bean ID, grinder ID, grind setting snapshot, dose g, water temperature °C, total seconds, flavor tag IDs, notes, optional integer rating |
| V60 brew | Common brew fields plus hot/iced mode, hot water ml, ice g, and an ordered list of pour volumes in ml |
| Espresso brew | Common brew fields plus yield g and whether yield was manually set |
| Preferences | Singleton ID, Arabic/English locale, system/light/dark theme |
| Backup v1 | Schema version, export timestamp, all beans, grinders, brews, and preferences |
| Reference bean | Roaster, name, origin, optional variety, process, roast level and roast date, product source URL, and optional method-specific recipe measurements |

## Design decisions

- Keep all rules and numeric defaults in `src/config.ts` and behavior in pure functions. See [domain rules](docs/domain-rules.md) for freshness boundaries, ratio conventions, and taxonomy.
- Preserve historical brew settings. Repeating a brew opens a prefilled, unsaved draft. Editing retains the original brew time.
- Beans and grinders must exist before a brew is saved. Grinders ship with editable names and blank default settings because grind values vary. Start the history and bean collection empty.
- Use a versioned JSON file, validate record shapes and references before restoring, and replace the local database only after explicit confirmation. IndexedDB data belongs to the current browser profile and origin.
- Use CSS logical properties and a two-dictionary translation function with English fallback. Bundle visual assets locally and precache the app shell for offline use after the initial online visit. See [UI rules](docs/ui-rules.md).
- Use a static deployment with HTTPS. Notify open tabs when an update has activated and let users reload after saving any draft. Keep repository setup portable and put optional migration drafts in documentation.
- Use hash-based navigation so deep links work on static hosts and offline without rewrite rules.
- Preview and build use the checked-in reference asset. The site reads it on bean and brew forms and never uses the Python collector at runtime.
- Rank personal recipes by rating and then by date. Link a roaster recipe to the explicitly selected listing using the optional bean source URL. Keeping this field optional preserves compatibility with older v1 backups.

## Implementation map

| Area | Source |
| --- | --- |
| Coffee configuration and pure calculations | `src/config.ts`, `src/coffee.ts` |
| Persistent schemas, backup validation, and IndexedDB transactions | `src/models.ts`, `src/backup.ts`, `src/db.ts` |
| App navigation, shared controls, translations, and theme | `src/app.tsx`, `src/routes.ts`, `src/components.tsx`, `src/i18n.ts`, `src/styles.css` |
| History, brew entry, collections, and settings | `src/screens/` |
| Manifest, service worker, and local image assets | `vite.config.ts`, `public/` |
| Reference catalog refresh, validation, and autocomplete | `scripts/build_reference.py`, `docs/reference-data.md`, `public/reference-beans.json`, `src/reference-beans.ts` |
| Best Recipe and history comparison | `src/brew-recipe.ts`, `src/screens/best-recipe.tsx`, `src/brew-comparison.ts`, `src/screens/history.tsx` |

For a future schema change, version IndexedDB and the JSON format independently. Preserve v1 restore compatibility or add an explicit migration before accepting a newer format. Normalize imported UTC timestamps to milliseconds and order brew history chronologically. See the [database migration instructions](docs/database-migrations.md) for the tested upgrade path.

## Current status

- Phases 1 and 2 are complete. Use `npm ci` and `npm run dev` from the repository root, or `npm run build` followed by `npm run preview` to test the production PWA.
- Beans and grinders support creation and editing. The journal supports hot and iced V60, espresso, bilingual tasting chips, ratings, history filters, detail, edit, and repeat.
- The production app includes an Arabic install manifest and local fonts, images, and icons in the service worker cache. Settings contains persisted language and theme choices and a validated, atomic backup restore.
- The offline reference snapshot contains 24 entries, split evenly between the two stores. See [reference-data instructions](docs/reference-data.md) for policy review, regeneration, and Python tests. No sampled listing exposed qualifying numeric brew measurements. Best Recipe therefore shows personal brews for the shipped catalog.
- Both local recipe shortcuts and the autocomplete work offline once the production service worker has activated. Edge checks covered editable autofill, ranked recipes, repeat and comparison, offline suggestions, and the source-link branch with a numeric recipe fixture.
- Catalog switches preserve manual fact edits. New brew temperature follows the final bean roast. Restores normalize UTC timestamps to milliseconds, and History and Repeat Last Brew use chronological order. The collector accepts the Arabic espresso heading and decimal measurements.
- IndexedDB remains at version 1, with a tested example of upgrading a populated journal. Mobile Edge verified that malformed, incomplete, and wrong-version backups show an error and preserve local data.
- Open tabs check for a PWA update when online and visible and offer reload after a new worker takes control. The production update test preserved a draft until reload and then loaded the new page offline. See [REVIEW.md](REVIEW.md).
- Typecheck, lint, 44 Vitest tests, nine Python tests, and the production build pass.
- The [README](README.md) documents local setup, offline preview, and HTTPS deployment to Netlify or Vercel. The [Claude Code migration note](docs/CLAUDE_CODE_MIGRATION.md) contains the first-session checklist and review-only settings and skill drafts.
- The production build was verified locally in Edge. Installation from a live HTTPS deployment and device-specific browser behavior can be checked after choosing a host.

## Next steps

1. For a fresh checkout or agent handoff, read `AGENTS.md` and this spec, install dependencies, and rerun typecheck, lint, tests, and build.
2. For schema changes, follow the [tested upgrade path](docs/database-migrations.md) and preserve v1 JSON restore compatibility. When refreshing the reference snapshot, review both stores' current policies and verify the generated diff. Preserve existing local brews, photos, and v1 backups.
3. The next individual brewing tools are configurable timers and recipe sharing. Phase 3 trends and community features remain planned.

## CHANGELOG

- 2026-11-21 — Milestone 5. Documented and tested a Dexie upgrade, verified backup rejection in the app, and added a reload prompt to recover stale open tabs after service worker updates. Recorded the checks in REVIEW.md.
- 2026-11-21 — Milestone 4. Fixed stale catalog facts during bean entry, mixed-precision restore timestamps and brew ordering, and Arabic espresso recipe parsing. Added regressions for all three fixes.
- 2026-11-21 — Milestone 3. Added the factual catalog generator and offline reference snapshot, editable bean autocomplete, ranked personal recipes, linked numeric roaster recipes when present, and History shortcuts for repeat and comparison.
- 2026-11-21 — Milestone 2. Finalized local run and deployment documentation, added the reviewed-for-syntax migration drafts, and verified that recipe measurements remain editable outside suggested ranges.
- 2026-11-21 — Milestone 1. Implemented the Phase 1 journal, Arabic-first UI, local backup and restore, and installable offline build. Verified unit tests and Edge desktop and mobile flows.
- 2026-11-21 — Milestone 0. Defined the Phase 1 scope, later phases, data shapes, domain decisions, UI rules, and feature workflow.
