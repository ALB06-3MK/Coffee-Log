# Coffee Log project specification

Coffee Log is a mobile-first Arabic coffee journal for daily V60 and espresso brewing. It is an installable PWA with IndexedDB persistence and JSON backup and restore. It is a static Vite app with no backend.

## Phase 1 — Local coffee journal

1. Establish repository documentation, tooling, tests, a lockfile, and Git milestones.
2. Implement beans and grinder collections. A bean records name, origin, region, variety, process, roast level, optional body and roaster, bag flavor tags, optional bag photo, and either a quick freshness category or roast date. Region, variety and process are optional. Users add their own grinders, with optional common-name chips. Custom grinders and free-text settings accommodate different scales.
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
| Bean | ID, name, origin, optional region, variety and process (may be empty), light/medium/dark roast, optional body, optional roaster and reference source URL, bag flavor tag IDs, optional roaster tasting notes as written, optional image data URL, quick category or precise roast date, created and updated timestamps |
| Grinder | ID, name, free-text default setting, created and updated timestamps |
| Brew | ID, brewed timestamp, updated timestamp, bean ID, grinder ID, grind setting snapshot, dose g, water temperature °C, total seconds, flavor tag IDs, notes, optional integer rating |
| V60 brew | Common brew fields plus hot/iced mode, hot water ml, ice g, and an ordered list of pour volumes in ml |
| Espresso brew | Common brew fields plus yield g and whether yield was manually set |
| Preferences | Singleton ID, Arabic/English locale, system/light/dark theme |
| Backup v1 | Schema version, export timestamp, all beans, grinders, brews, and preferences |
| Reference bean | Roaster, optional store-provided English roaster name, name, origin, optional region, variety, process, body, tasting notes, bag weights, roast level and roast date, product source URL, and optional method-specific recipe measurements |

## Design decisions

- Keep all rules and numeric defaults in `src/config.ts` and behavior in pure functions. See [domain rules](docs/domain-rules.md) for freshness boundaries, ratio conventions, and taxonomy.
- Preserve historical brew settings. Repeating a brew opens a prefilled, unsaved draft. Editing retains the original brew time.
- Beans and grinders must exist before a brew is saved. No grinders are seeded; users add their own because grind scales vary, and the app gives texture guidance only, never click numbers. Start the history, bean and grinder collections empty. Existing installs keep any grinders already saved, and unused grinders can be deleted.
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

- Published (2026-12-10) at https://alb06-3mk.github.io/Coffee-Log/. Every push to master deploys through .github/workflows/pages.yml, so push only with the owner's approval.
- Feedback round 3 (2026-12-10). The taste guide splits each fix into V60 and espresso columns and adds espresso shot-time, tamping and channeling guidance. A shared recipe PNG now carries a QR code; "Import a friend's recipe" (new brew screen) reads it on-device, validates it, adds the bean if missing and fills the brew form with an empty grind. Record ids work over plain http, so a phone on the home network can save. The catalog was refreshed (785 entries); the wtr.sa crawl stopped early on an HTTP 302.
- Feedback round 2 (2026-12-10). Search matches the start of a name or word (typing س shows only names starting with س). The flavor pickers show a summary of chosen flavors beside the list. The brew form records the cup taste (sour, bitter, light, balanced, heavy, sweet) and shows dial-in advice; a cup that needs adjusting gets an advice sheet before the final save. Taste appears in brew details and the VS comparison. A taste guide (Beans tab) explains each taste, its causes and the fix, plus how bag notes change expectations. A Share page (after Grinders) builds animated recipe cards from saved brews or a hand-written recipe and shares them as text or a PNG image. "Brew now!" offers a pour-count timer with an optional 3-2-1 countdown, clock-based timing, wake lock, and a link that opens the brew form with the time filled.
- Redesign milestone (2026-12-10). New "coffee leaf and cherry" palette for light and dark, glass icon tiles, emoji flavor chips grouped in collapsible sections, SVG method illustrations, a floating iPhone-style tab bar, one entrance motion per screen, and a greeting plus weekly summary on the home screen. Beans has two tabs (my beans, roasters); catalog beans open in a bottom sheet with large tasting-note tiles and add straight to the bean form, which fills roaster, region, variety, process and notes from the listing. The brew form uses three method cards; iPhone-style scroll wheels for dose, water temperature (85–95 °C) and time (V60 0–25 min and 0–59 s); −/+10 buttons for water and ice; a separate grind recommendation; and English units. Best Recipe was removed from the form. Comparison shows two brew picks (bean, method, hot or iced, numbered per bean instead of a date) facing each other with animated bars. Brew details lead with ratio, dose and time, then a grinder row and a pour timeline. Facts use pills instead of dot separators. The bean form searches roasters as you type and lists the chosen roaster's beans with notes. Grinders are no longer seeded.
- Local catalog branch. The Arabic-first offline PWA logs hot/iced V60 and espresso and supports editable repeats, one-tap Quick Log, grinders, ratings, bag photos, optional tasting tags and method-specific peak guidance. History supports filtering, comparison and print/PDF. Settings exports JSON or CSV and restores validated JSON in one transaction.
- The local roaster catalog supports search, editable bean prefills and published tasting-note matching. See [reference-data.md](docs/reference-data.md) for measured coverage, sources and gaps. Personal ranked recipes are available on the brew form. The guided recipe library and timer remain roadmap items.
- Production Dexie and backup formats are v1. Tests reopen an independently seeded v1 database, exercise a test-only future upgrade, and compare complete records after exporting and restoring JSON. The large-history browser suite checks 5,000 brews, 5,000 synthetic catalog rows, Arabic mobile layout, keyboard focus, direct and editable repeats, backup validation and offline reload.
- Run the [handoff commands](docs/CLAUDE_CODE_MIGRATION.md) from the catalog worktree. See [USER_GUIDE.md](USER_GUIDE.md) for the Arabic guide.

### Local QA results

- Clean install, typecheck, ESLint, 55 Vitest tests, 15 Python tests, production build and the Playwright suite pass. The browser check uses an isolated 360 × 800 Edge profile with reduced motion and Arabic RTL.
- With 5,000 brews and 5,000 synthetic catalog entries, the final populated history reload took 453 ms, one-tap logging took 419 ms, and catalog search plus opening a roaster took 85 ms. Earlier runs under heavier host load took up to 1.2 s, 1.1 s and 0.25 s respectively. The suite verifies bounded row counts and reaches the last history entry.
- Lighthouse 13.6 mobile home accessibility scored 100. Three consecutive cold audits of the final production build scored 93, 91 and 93 for performance and 100 each for accessibility. Earlier development runs on this host varied from 59 to 85; compare several runs under comparable load. Lighthouse 11.7.1 scored the PWA 100 in a separate one-time check. The locked Lighthouse version reports performance and accessibility. Production smoke covers service-worker control and offline reload with saved data.
- Checks include a real backup download and restore, an invalid import, keyboard focus, an empty bean collection, primary page widths and console errors during the brew flow. Automated checks do not cover every assistive technology, error condition or device.

## Next steps

- After the owner reviews on an iPhone: statistics, an optional per-bean page, then a private GitHub Pages deployment for "Add to Home Screen". Each friend keeps their own on-device data.
- Roasters whose store pages give only an Arabic name stay in Arabic. Add an English name only from a roaster or store source, never by guessing.

- Repeat mobile regression checks after changes. Use `node scripts/audit-mobile.mjs` with the built local app and inspect LCP and main-thread blocking under the default mobile simulation. A diagnostic trace included GPU tasks and unattributed tasks. Add timer and recipe-library smoke paths as those screens ship. Broader screen-reader and physical-device coverage remains open.

- LEAP 2 pending: starter recipe library with editable favorites, guided timers, coordinated scaling, palate and catalog matches, heatmap and consistency insights, daily cup counts and optional caffeine, and cafe visits with search and backup. Cost trends depend on LEAP 1 cost capture. AeroPress logging depends on expanded methods.

- LEAP 1 remaining groups: optional sensory scores and radar, additional method templates and advanced fields, equipment defaults, water presets, extraction yield, compressed brew photos and backup size warning, per-cup cost and currency, and per-method field visibility. Each persisted model change needs a tested versioned Dexie upgrade. Keep Advanced collapsed initially.

For the remaining redesign roadmap, use the current catalog tip as the starting point. Inventory the shared styling in src/styles.css and the controls in src/components.tsx, then implement the redesign across all screens. Complete the following milestones in order. For each, run typecheck, lint, Vitest, build and Python tests, exercise affected UI paths, update this spec, commit locally and tag after-m<N>. Keep all assets bundled and all Git operations local.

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

- 2026-12-11 - New app icons with the Rashfa wordmark (iPhone apple-touch-icon 180, 192, 512 and maskable), drawn by scripts/make-icons.mjs.
- 2026-12-11 - Brew now!: dose wheel from 1 to 50 g, hot water and ice steppers (10 at a time, or typed), and an amount for each pour that must add up to the hot water before starting. The amounts reach the brew form even after a very short timer. Full review: every screen renders on mobile without overflow or console errors, and npm audit reports no vulnerabilities.
- 2026-12-11 - Renamed the app to Rashfa (رشفة) with a Ruqaa wordmark (Aref Ruqaa, bundled): a V60 between ش and ف and a falling drop as the dot of ف. Storage keys and the site link are unchanged, so saved data stays.
- 2026-12-11 - Brew now! (renamed): dose, water or yield and ice before starting, live ratio, target time per method (hot 2:30-3:30, iced 1:30-2:30, espresso 27-36 sec), a fast/on-target/slow verdict with grind advice, amounts carried into the brew form, a skip option, and an entry on the log screen.
- 2026-12-10 - Starred recipes: star any brew, give it a name (default roaster and bean), see it in "My recipes" on the log, open and reuse it. Optional field, older backups stay valid.
- 2026-12-10 - Live camera QR scan for shared recipes; import linked from the Share page. Next: a starred "my recipe" per bean.
- 2026-12-10 - Published to GitHub Pages and fixed image and document paths under the sub-path.
- 2026-12-10 - Prepared GitHub Pages publishing (owner approved): sub-path build via BASE_PATH and a deploy workflow. Waiting for the repository to be created.
- 2026-12-10 — Feedback round 3: V60 and espresso guidance in the taste guide, recipe import from a QR picture, phone access over the home network, refreshed catalog.
- 2026-12-10 — Feedback round 2: first-letter search, chosen-flavor summary, cup taste with dial-in advice before saving, taste in comparison and details, taste guide, Share page with recipe cards and PNG export, and a Brew now! pour timer.
- 2026-12-10 — Redesign: new palette, glass icons, illustrations and motion; beans and roasters tabs with a bean sheet; auto-filled bean form with optional region, variety and process; method cards and minutes-and-seconds V60 time; user-added grinders with texture guidance; refreshed catalog with region, variety, process, tasting notes and store-provided English roaster names.
- 2026-11-26 — Added the Arabic guide and fresh-session commands, replaced stale status counts and recorded measured results and outstanding QA.
- 2026-11-26 — Added mobile Lighthouse, improved history startup and route focus, and verified Arabic mobile layout and error handling.
- 2026-11-26 — Added reproducible offline Playwright flows and a dev-only large-data benchmark. Long brew histories and roaster bean lists render a measured window of rows.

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
