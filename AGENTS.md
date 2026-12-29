# Rules for the coding agent
1. Read PAISAPILOT_BUILD_SPEC.md and PROGRESS.md before doing anything.
2. The files in lib/, app/api/, supabase/, scripts/ and tests/ are already tested. Do not rewrite them. Change one only to fix a failing test or a real error, and record why in PROGRESS.md.
3. Never read, print, edit or commit .env.local. Never ask for a key. Never put a secret in code.
4. After each phase: npm run typecheck && npm test && npm run build, then update PROGRESS.md and commit.
5. Do not invent Sarvam endpoints, models or parameters. Check node_modules/sarvamai types.
6. Never claim something works unless you ran it. List what you could not test.
