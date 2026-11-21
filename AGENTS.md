# Coffee Log

Coffee Log is an Arabic-first RTL PWA for recording V60 and espresso brews.
The app is mobile-first and stores data on the device with JSON backup and restore.

## Start here

- Read [PROJECT_SPEC.md](PROJECT_SPEC.md) before working. It holds the full scope, status, next steps, and changelog.
- Follow [coffee domain rules](docs/domain-rules.md), [UI rules](docs/ui-rules.md), and the [feature workflow](docs/workflow.md).
- Follow the [reference-data instructions](docs/reference-data.md) when refreshing the checked-in catalog.

## Stack and commands

Vite, React, strict TypeScript, Tailwind CSS, Dexie (IndexedDB), vite-plugin-pwa, Vitest, and ESLint.
Use Node 22.12+ on a supported release and install the locked dependencies with `npm ci`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Generate the PWA in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run test` | Run the Vitest suite once |
| `npm run lint` | Check application and build code |
| `npm run typecheck` | Check TypeScript without emitting files |

## Conventions

- Keep persisted models in `src/models.ts` and coffee configuration in `src/config.ts`.
- Keep coffee calculations and backup validation independent of React and IndexedDB.
- Use stable IDs for records and flavor tags. Preserve saved settings and user overrides when editing or repeating a brew.
- Use UI dictionaries for Arabic and English. Prefer logical layout properties and explicit units on numerical fields.
- Treat backup data as untrusted. Validate the entire backup before writing it in one transaction.

## Definition of done

- Run typecheck, lint, test, and build successfully. Exercise the affected UI paths, including RTL and mobile where relevant.
- Update status, next steps, and changelog in `PROJECT_SPEC.md` after each milestone. Make one descriptive Git commit per milestone.

## Migration

See [Claude Code migration](docs/CLAUDE_CODE_MIGRATION.md) for the first-session checklist and optional, review-only drafts.
