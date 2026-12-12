# AI Usage Notes

| Date | Tool | Used for | What went wrong | What I fixed |
| --- | --- | --- | --- | --- |
| 2026-12-12 | Antigravity (Gemini 4 Hydrogen High) | Audited `auth.schema.ts`, added and ran RED integration test for `< 8` char password (`ce4fa85`) | Nothing in this cycle | Reviewed the RED output and confirmed it failed with 201, not a setup error
| 2026-12-12 | Antigravity (Gemini 4 Hydrogen High) | Password minimum length: RED then GREEN | Nothing in this cycle | Checked the diff stayed to one line and the RED test was not edited