# AI Usage Notes

| Date | Tool | Used for | What went wrong | What I fixed |
| --- | --- | --- | --- | --- |
| 2026-12-12 | Antigravity (Gemini 4 Hydrogen High) | Audited `auth.schema.ts`, added and ran RED integration test for `< 8` char password (`ce4fa85`) | Initial `git add`/`git commit` failed on `.git/index.lock` permission denied in sandbox | Re-ran `git add`/`git commit` with sandbox bypass; human reviews before GREEN |
