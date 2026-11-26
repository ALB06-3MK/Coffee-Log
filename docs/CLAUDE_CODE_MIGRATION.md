# Claude Code migration

## First session

Open the local catalog worktree, read AGENTS.md, PROJECT_SPEC.md and docs/, then summarize Current status and Next steps. Confirm the branch before changing files. With Node 22.12+ on a supported release, Python 3.10+ and Microsoft Edge installed, run these commands from PowerShell. The browser suites create temporary profiles and local preview servers.

```powershell
Set-Location -LiteralPath 'D:\Coffee Log Catalog'
git status --short --branch
npm ci
npm run typecheck
npm run lint
npm run test
python -B -m unittest discover -s scripts
npm run build
node scripts/smoke.mjs
node scripts/audit-mobile.mjs
```

Expected results here are 55 Vitest and 15 Python tests plus passing Playwright. The mobile Lighthouse runner fails its threshold if either performance or accessibility is below 90. Final cold mobile runs passed on this host (performance 93, 91, 93; accessibility 100). See PROJECT_SPEC.md for measured results before changing code. Timer and recipe-library screens are still planned.

Use `npm run dev` for editing or `npm run preview` to open the production build. To use installed Chrome for browser checks set `$env:BROWSER_CHANNEL='chrome'`. The smoke test generates synthetic data in its isolated profile. To write equivalent fixtures to a new directory, run `node scripts/seed-performance.mjs ./local-test-fixtures`. See [the Arabic guide](../USER_GUIDE.md), [catalog refresh instructions](reference-data.md) and [database migration notes](database-migrations.md).

Claude Code v2.1.277 and later can load `AGENTS.md` by default if there is no applicable `CLAUDE.md` or `CLAUDE.local.md` in the working directory or its parents. Read the file explicitly if your version or settings skip it. If you later add a root `CLAUDE.md`, put `@AGENTS.md` on its own line to import the shared instructions. [Claude Code project instructions](https://code.claude.com/docs/en/memory#when-claude-code-reads-agentsmd)

## `.claude/settings.json` — draft, review before use

This draft allows the exact npm scripts in `package.json` and includes a Bash hook for Git Bash or another Bash shell. Review the rules for your installed Claude Code version and shell before saving them. [Permissions](https://code.claude.com/docs/en/permissions) · [Hooks](https://code.claude.com/docs/en/hooks)

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "allow": [
      "Bash(npm run dev)",
      "Bash(npm run build)",
      "Bash(npm run preview)",
      "Bash(npm run test)",
      "Bash(npm run lint)",
      "Bash(npm run typecheck)",
      "PowerShell(npm run dev)",
      "PowerShell(npm run build)",
      "PowerShell(npm run preview)",
      "PowerShell(npm run test)",
      "PowerShell(npm run lint)",
      "PowerShell(npm run typecheck)"
    ],
    "deny": [
      "Bash(rm -rf *)",
      "Bash(rm -fr *)",
      "PowerShell(Remove-Item *)",
      "PowerShell(rm *)",
      "Read(./.env)",
      "Read(./.env.*)",
      "Read(./**/.env)",
      "Read(./**/.env.*)"
    ]
  },
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "shell": "bash",
            "command": "cd \"$CLAUDE_PROJECT_DIR\" && npm run typecheck",
            "timeout": 60
          }
        ]
      }
    ]
  }
}
```

For a PowerShell-only setup on Windows, review `"shell": "powershell"` and use this hook command in its place:

```powershell
Set-Location -LiteralPath $env:CLAUDE_PROJECT_DIR -ErrorAction Stop
npm.cmd run typecheck
exit $LASTEXITCODE
```

## `.claude/skills/new-feature/SKILL.md` — draft, review before use

```markdown
---
name: new-feature
description: Implement a Coffee Log feature using the repository milestone workflow.
disable-model-invocation: true
---

1. Read AGENTS.md, PROJECT_SPEC.md, and docs/workflow.md.
2. Update the relevant phase, design, or next steps in PROJECT_SPEC.md.
3. Implement the feature. Apply docs/domain-rules.md and docs/ui-rules.md where relevant.
4. Add or update focused tests. Run npm run typecheck, npm run lint, npm run test, and npm run build. Exercise the affected UI paths.
5. Update Current status, Next steps, and CHANGELOG in PROJECT_SPEC.md. Commit the milestone once with a descriptive message.
```

[Claude Code skills](https://code.claude.com/docs/en/skills)

## Optional rules and setup

- If scoped rules become useful, add pointers from `.claude/rules/` to `docs/domain-rules.md` for coffee logic and `docs/ui-rules.md` for screens and styles. Keep `docs/workflow.md` available to every agent through `AGENTS.md`.
- A single session and the repository docs are sufficient for this project. Skip extra subagents and agent-memory folders.

## Local milestone handoff

The D: checkout has completed M1 of the personal app roadmap. Begin with the first-session commands above, then run `python -B -m unittest discover -s scripts`. Read the full M2–M7 acceptance criteria under Next steps in PROJECT_SPEC.md. Begin M2 with the shared tokens and controls. Keep commits and milestone tags local.
