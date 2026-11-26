# Claude Code migration

The catalog worktree includes the first LEAP logging group. Verify quick logging from a history card and continue with sensory scoring from PROJECT_SPEC.md.

Test print/PDF from a bean card and Settings, and CSV from Settings.

LEAP 2 adds derived peak-window guidance. Verify both methods on a precisely dated bean and use the LEAP 2 list in the spec for remaining groups.

## First session

1. Open Claude Code at the Coffee Log repository root.
2. Ask it to read `AGENTS.md` and `PROJECT_SPEC.md` and summarize the current status, the next milestone, and any unresolved checks.
3. Run `npm ci` on a fresh checkout. Then run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build`. Compare the results with the spec before making changes.

The build uses the committed reference catalog. For catalog changes, use the separate [Python refresh and test commands](reference-data.md) after reviewing the store policies. The npm scripts and draft hook are unchanged.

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
