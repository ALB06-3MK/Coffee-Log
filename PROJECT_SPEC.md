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

- LEAP 3 verifies independently created v1 data against the current production database and tests complete journal backup round trips.

- Bean cards and the brew journal support local print/PDF. Settings also exports brew CSV.
- LEAP 2 starts with method-specific peak guidance on saved bean cards. It derives its result locally from the precise roast date.

- LEAP 1 Quick Log adds direct saving and optional inline adjustments on history cards and detail pages. New brew pickers prioritize the most recently used beans and grinders. Database and backup remain v1.

- Personal app roadmap M1 is verified. M2 through M7 await implementation. The baseline has 44 passing Vitest tests and nine passing Python tests.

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

- LEAP 3: benchmark 5,000 brews, run repeatable production browser checks and Lighthouse, and refresh the Arabic user guide and handoff.

- LEAP 2 pending: starter recipe library with editable favorites, guided timers, coordinated scaling, palate and catalog matches, heatmap and consistency insights, daily cup counts and optional caffeine, and cafe visits with search and backup. Cost trends depend on LEAP 1 cost capture. AeroPress logging depends on expanded methods.

- LEAP 1 remaining groups: optional sensory scores and radar, additional method templates and advanced fields, equipment defaults, water presets, extraction yield, compressed brew photos and backup size warning, per-cup cost and currency, and per-method field visibility. Each persisted model change needs a tested versioned Dexie upgrade. Keep Advanced collapsed initially.

Start M2 from the local after-m1 tag. Inventory the shared styling in src/styles.css and the controls in src/components.tsx, then implement the redesign across all screens. Complete the following milestones in order. For each, run typecheck, lint, Vitest, build and Python tests, exercise affected UI paths, update this spec, commit locally and tag after-m<N>. Keep all assets bundled and all Git operations local.

M2 - DESIGN SYSTEM AND FULL REDESIGN
- Design tokens (color, type scale, spacing, radius, shadow) in one place; light + dark themes; warm premium coffee palette; self-hosted Arabic font (IBM Plex Sans Arabic or Tajawal) with a clean Latin pairing.
- Reusable components (buttons, cards, chips, inputs, sheets, toasts, segmented controls), bottom navigation, large numeric typography for dose/ratio/time.
- Custom SVG illustration set: V60 dripper, espresso cup, coffee bean, grinder, kettle, plus warm empty states for every list. App icon incl. maskable variants, splash/theme colors.
- Brew screen: a hero summary card with the live ratio, method switch, steppers for numbers (tap +/-, long-press repeat), freshness badges on beans, star rating with satisfying feedback, subtle transitions, haptics where supported, a short first-run onboarding.
- Redesign every existing screen with these components.

M3 - TIMERS
- V60 step timer: schedule generated from dose, mode (hot/iced) and pours count, editable per brew (defaults in config, e.g. bloom ~2x dose for ~35s, then even pours to the target total). Each step shows target cumulative weight and time; current step highlighted.
- Espresso timer: start/stop with a live 27-35s band (color-coded); result fills the brew's time field.
- Big readable display, screen wake lock, sound + vibration cues (toggle in Settings), offline. Use clock timestamps, not setInterval counting, so it stays correct when backgrounded.
- Works with or without a saved recipe; "Start brew" from a saved or repeated brew prefills everything; schedules save with a recipe.
- Tests with an injectable clock.

M4 - BEANS: KNOWLEDGE, INVENTORY, CATALOG
- Bundled curated knowledge base (Arabic + English): origins with regions, common varieties (e.g. Heirloom, Geisha, Caturra, Bourbon, SL28), processes (washed, natural, honey, anaerobic), typical flavor notes. Use it for smart autocomplete and for suggesting flavor tags. Mark it as general guidance.
- Bean detail page: freshness timeline with a "peak window" indicator from roast date, best-rated brews, full brew history, notes.
- Inventory: optional bag weight; each brew deducts its dose; remaining grams and a "running low" indicator; archive finished bags.
- Expand the reference catalog via scripts/build_reference.py: more pages and roasters from the two stores, strictly within each site's robots.txt/terms, 1 request/second, factual fields only (roaster, bean name, origin, variety/process/roast level, roast date, source URL). Never copy descriptions or photos. Document how to refresh it. The app must work fine if the catalog is missing or malformed.

M5 - DIAL-IN, INSIGHTS, SHARING
1. Dial-in helper on the brew result: user picks Sour / Bitter / Weak / Harsh (espresso also: too fast / too slow); suggest ONE change at a time (grind, temp, ratio, time). Rules in docs/domain-rules.md, editable in config, framed as suggestions.
2. Insights with lightweight SVG charts (no heavy libraries): rating trend, average by method, best recipe per bean, most-used beans, grind setting vs rating per grinder, brews per week.
3. Sharing without a backend: a share card rendered to an image via canvas (Web Share API with download fallback) and a "recipe code" (compact JSON, copy/paste or a link with data in the URL hash) importable after validation. Never include photos or personal notes unless the user opts in.
Do NOT build community or accounts features.

M6 - EDITING AND DATA POWER
- Everything editable: beans, grinders, brews, recipes, tags. Deleting shows an undo toast (soft delete). Duplicate anywhere it makes sense.
- Global search across beans, brews and notes; favorites/pinned recipes; custom flavor tags.
- Backup: JSON (with photos, as now) plus a CSV export of brews. Restore stays validated and confirmed. Remind about backups when the last export is old (configurable).

M7 - FINAL QA AND HANDOFF
- Accessibility pass (contrast, focus, labels, reduced motion), Lighthouse check, 360px layout check, RTL and Arabic copy consistency, loading/empty/error states everywhere, performance (lazy-load charts and heavy screens).
- Local run docs: how to run dev, preview the production build, and open it from a phone over the local network (and what will not work without HTTPS, e.g. installing as a PWA).
- Handoff: PROJECT_SPEC.md "Current status" and docs/CLAUDE_CODE_MIGRATION.md match the real repo and list the exact first commands for a fresh Claude Code session.

## CHANGELOG

- 2026-11-26 — Added production v1 compatibility and complete JSON export/restore regressions.

- 2026-11-26 — Added print-ready bean and brew journal views plus spreadsheet-safe UTF-8 CSV.

- 2026-11-26 — LEAP 2. Added separate filter and espresso peak windows on bean cards with a precise roast date.

- 2026-11-26 — LEAP 1 Quick Log. Added one-tap repeats with inline recipe adjustments and recent-first pickers.

- 2026-11-26 — Catalog branch. Added automatic bilingual bag-flavor matching and source-listed tasting notes, process and body to bean cards, searchable roaster browsing, editable bean prefills, and a resumable public-store collector. See docs/reference-data.md for coverage.

- 2026-11-26 — M1. Reverified the three existing robustness fixes and the storage and service worker checks. Recorded the full remaining local roadmap and migration handoff.

- 2026-11-21 — Milestone 5. Documented and tested a Dexie upgrade, verified backup rejection in the app, and added a reload prompt to recover stale open tabs after service worker updates. Recorded the checks in REVIEW.md.
- 2026-11-21 — Milestone 4. Fixed stale catalog facts during bean entry, mixed-precision restore timestamps and brew ordering, and Arabic espresso recipe parsing. Added regressions for all three fixes.
- 2026-11-21 — Milestone 3. Added the factual catalog generator and offline reference snapshot, editable bean autocomplete, ranked personal recipes, linked numeric roaster recipes when present, and History shortcuts for repeat and comparison.
- 2026-11-21 — Milestone 2. Finalized local run and deployment documentation, added the reviewed-for-syntax migration drafts, and verified that recipe measurements remain editable outside suggested ranges.
- 2026-11-21 — Milestone 1. Implemented the Phase 1 journal, Arabic-first UI, local backup and restore, and installable offline build. Verified unit tests and Edge desktop and mobile flows.
- 2026-11-21 — Milestone 0. Defined the Phase 1 scope, later phases, data shapes, domain decisions, UI rules, and feature workflow.
