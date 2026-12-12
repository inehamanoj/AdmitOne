# AI Usage Notes

| Date | Tool | Used for | What went wrong | What I fixed |
| --- | --- | --- | --- | --- |
| 2026-12-12 | Antigravity (Gemini 4 Hydrogen High) | Audited `auth.schema.ts`, added and ran RED integration test for `< 8` char password (`ce4fa85`) | Nothing in this cycle | Reviewed the RED output and confirmed it failed with 201, not a setup error
| 2026-12-12 | Antigravity (Gemini 4 Hydrogen High) | Password minimum length: RED then GREEN | Nothing in this cycle | Checked the diff stayed to one line and the RED test was not edited
| 2026-12-12 | Antigravity (Gemini 4 Hydrogen High) | Audited `user.repository.ts` and `error.middleware.ts`, probed duplicate email (500), and added RED test for 409 `CONFLICT` (`debd245`) | Probe one-liner hit PowerShell quoting/ESM hiccups before running cleanly | Verified the 500 failure output and kept the diff scoped to the new RED test
| 2026-12-12 | Antigravity (Gemini 4 Hydrogen High) | Added `ConflictError` and caught Prisma `P2002` in `user.repository.ts` so duplicate email returns `409 CONFLICT` (`d3a281e`) | Sandboxed `git commit` hit `.git/index.lock` permission denied before succeeding outside sandbox | Verified all 6 tests, typecheck, lint, and format check passed without altering tests or schema
| 2026-12-12 | Antigravity (Gemini 4 Hydrogen High) | Added RED integration tests (`0bead72`) and implemented `POST /api/auth/login` with bcrypt + JWT (`a229253`) | Default parallel Vitest execution raced on `resetDatabase()` across test files; sandboxed `git commit` hit `.git/index.lock` permission denied | Ran Vitest with `--no-file-parallelism` to confirm clean 404 RED failures and full 9/9 GREEN pass without modifying `vitest.config.ts` or existing tests
