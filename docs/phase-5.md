# Phase 5 · Exam system development notes

Pair frontend f75217157ce2b7f4104e83d382d02398c12cdd51 with backend 9edc100d70a52d980fda74a7af6587dbfce9f3df on design/exams-d1-phase-5. The production workflow still pins the earlier backend. Do not release either component alone.

## Changes

- New question_banks versions, answer_rows referencing attempts, delete_plans and migration marker in the existing D1 database. Existing revisions and teacher edits are preserved. No backfill of unavailable responses.
- Circle practice uses the previously public material. Graded rounds require a teacher-created link and a private bank imported through the teacher interface. Never commit a private bank. Legacy links without a version cannot start a new graded attempt. Regenerate QR codes after import.
- Each new link pins a bank version, configuration and optional Bangkok time window. Early manual closure stops new starts. Existing tickets retain their deadline. Closing time limits the timer.
- Authenticated reports page through all results and support filtering, Excel, item analysis and scoped cleanup. Old submissions lack individual answers. Deletion does not remove external copies, unfinished attempts, bank versions or exams.
- Teacher access uses the existing single administrator secret. This does not isolate different teachers who share it.

## Checks before release

Run node cloudflare-d1/test.mjs on the paired backend checkout with Node 24. Synthetic SQLite tests cover authorization, conflicting writes, answer replay, closing a round, pagination over 10,000 rows, stale deletion plans, and cascading deletes. Local browser integration checked bank import, a 20-item submission, Excel and deletion. No production data was used.

On staging, check actual D1 migrations and rollback on a sanitized copy, import a teacher-only bank, compare old totals, test simultaneous class starts and individual mobile browsers, inspect figures, test old links and export in desktop Excel. Review shared-secret scope and any third-party score destinations. Rotate exposed credentials before deployment. Preserve a backup and obtain explicit release approval before updating the pinned workflow or main. If rollback is needed, stop new starts and reconcile active tickets first. Do not drop the new tables.
