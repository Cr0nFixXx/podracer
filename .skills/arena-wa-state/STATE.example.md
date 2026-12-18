# STATE.example.md
Part of the Skill: arena-wa-state
## GIT
**Repo:** `https://github.com/example/repo.git`
**Base Branch:** `%GIVEN-BASE%` at `45ef1364a2cd61598a813ff30d07faa635fafc5d`
**Session Branch:** `%GIVEN-BASE%_%LLMNAME/ID%`
**Last Successful Commit:** `1e3ed2a`
## TASK DESCRIPTION
**Session Number:** 3
<!-- Paste the user's task verbatim here, plus constraints, do/don't lists, priorities. -->
## TODO PROGRESS LIST
1. [ ] *Part 1*
    - [x] *Step 1A*
    - [ ] *Step 1B*
    - [ ] *Step 1C*
2. [x] *Part 2*
    - [x] *Step 2A*
    - [x] *Step 2B*
3. [ ] *Part 3*
    - [x] *Step 3A*
    - [x] *Step 3B*
    - [x] *Step 3C*
    - [ ] *Step 3D*
## DETAILS
### CURRENT PART/STEP
<!-- What you are actively working on right now. Enough detail that a fresh agent after a reset can pick up without asking questions. -->
### NEXT STEP
<!-- Name + short description of the single next bounded step to do after current. -->
### LAST CHANGES
<!-- Newest first. Add one block per completed step. -->
#### <timestamp or commit short-sha> — <step title>
##### FILES
- `path/to/file.ext` — one-line change summary
- `path/to/other.ts` — one-line change summary
##### COMPLETED STEPS
- concrete bullet points of what was done in this step
- facts, decisions, measurements
### CHECKS
| Check        | Last run                | Result | Notes                                     |
|--------------|-------------------------|--------|-------------------------------------------|
| typecheck    | `<commit>`, <ISO time>  | pass   |                                           |
| unit tests   | `<commit>`, <ISO time>  | pass   | `npm run check:unit` → n/n passed          |
| pod audit    | —                       | ?      |                                           |
| build        | `<commit>`, <ISO time>  | pass   | `npm run build` → dist/index.html <size>   |
<!-- Repeat rows as needed. Use "pass" / "fail" / "skip" / "?". -->
## PROBLEMS/LIMITS
- Known issues, open questions, things intentionally skipped, environment limits.
- Keep this section honest; it is how you resume after a reset without repeating mistakes.
## COMMITS
<!-- Newest first. Keep short-sha + imperative message. -->
- **`5e54dad`:** `<commit message>`
- **`01c37ad`:** `<commit message>`
- **`a1a211d`:** `<commit message>`
- **`e2a379f`:** `<commit message>`
- **`8a520dd`:** `<commit message>`
