# Feature workflow

1. Read `AGENTS.md`, `PROJECT_SPEC.md`, and the applicable docs. Update the relevant phase, data design, or next steps in the spec before implementation. Keep the requested scope explicit.
2. Implement through the normal application entry points. Keep coffee rules in the central config and pure logic. Review migrations, backup compatibility, keyboard interaction, RTL, and mobile at the affected surfaces.
3. Add or update tests for new pure behavior or a specific regression. Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build`. Exercise the affected app flows on a local server.
4. Update Current status, Next steps, and Changelog in `PROJECT_SPEC.md`. Note any unresolved verification and complete one clear Git commit for the milestone.

Use ordinary repository files, npm, and Git. Treat tool-specific setup as optional and keep project behavior independent of a particular coding agent.
