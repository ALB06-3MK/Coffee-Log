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

- Start with a small, attributed reference-bean schema and a read-only catalog prototype. Evaluate [Modern Supply](https://modernsupply.com.sa/) and [WTR](https://wtr.sa/ar) as future references. Resolve data permissions, provenance, and Arabic localization before importing listings.
- Plan the best-recipe panel based on personal brew history and ratings.
- Plan configurable brewing timers and recipe sharing.

## Phase 3 — Trends and community

- Plan personal brewing stats and trend views, with metrics and consent agreed before implementation.
- Evaluate community features separately once privacy, moderation, and sharing behavior have been defined. Decide then whether a backend is justified.

## Data models

Persist these shapes in `src/models.ts`. IDs are strings and timestamps are ISO UTC. Roast dates are local calendar dates in `YYYY-MM-DD` form.

| Record | Fields |
| --- | --- |
| Bean | ID, name, origin, region, variety, process, light/medium/dark roast, optional body, optional roaster, bag flavor tag IDs, optional image data URL, quick category or precise roast date, created and updated timestamps |
| Grinder | ID, name, free-text default setting, created and updated timestamps |
| Brew | ID, brewed timestamp, updated timestamp, bean ID, grinder ID, grind setting snapshot, dose g, water temperature °C, total seconds, flavor tag IDs, notes, optional integer rating |
| V60 brew | Common brew fields plus hot/iced mode, hot water ml, ice g, and an ordered list of pour volumes in ml |
| Espresso brew | Common brew fields plus yield g and whether yield was manually set |
| Preferences | Singleton ID, Arabic/English locale, system/light/dark theme |
| Backup v1 | Schema version, export timestamp, all beans, grinders, brews, and preferences |

## Design decisions

- Keep all rules and numeric defaults in `src/config.ts` and behavior in pure functions. See [domain rules](docs/domain-rules.md) for freshness boundaries, ratio conventions, and taxonomy.
- Preserve historical brew settings. Repeating a brew opens a prefilled, unsaved draft. Editing retains the original brew time.
- Beans and grinders must exist before a brew is saved. Grinders ship with editable names and blank default settings because grind values vary. Start the history and bean collection empty.
- Use a versioned JSON file, validate record shapes and references before restoring, and replace the local database only after explicit confirmation. IndexedDB data belongs to the current browser profile and origin.
- Use CSS logical properties and a two-dictionary translation function with English fallback. Bundle visual assets locally and precache the app shell for offline use after the initial online visit. See [UI rules](docs/ui-rules.md).
- Use a static deployment with HTTPS. Keep repository setup portable and put optional migration drafts in documentation.

## Current status

- Setup milestone complete. The project scope and conventions are documented. Application code, dependencies, and verification are pending.

## Next steps

1. Create the Vite package, schemas, coffee logic, database and tests.
2. Build the Arabic-first application and PWA assets, then verify the critical paths.
3. Complete the README and migration note and run the final quality checks.

## Changelog

- 2026-11-21 — Milestone 0. Defined the Phase 1 scope, later phases, data shapes, domain decisions, UI rules, and feature workflow.
