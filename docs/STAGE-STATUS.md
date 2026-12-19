# Cooperative implementation stage tracker

This tracker separates code work from deployment and operational verification. A stage is not production-complete merely because its source code exists.

| Stage | Scope | Current status |
|---|---|---|
| 1 | Repair existing frontend/backend and establish validation | Source repairs and GitHub Actions syntax checks are in place. |
| 2 | Registration, Google sign-in foundation and membership approval | Implemented in source. Manual registration and approval are covered by mocked Apps Script tests. Google sign-in still needs a real OAuth Web client and live token test. |
| 3 | Multiple roles, official-only totals and member privacy | Backend permission checks and role-scoped request views are implemented. Privacy boundaries are covered by source checks and mocked API tests. |
| 4 | Four ledgers, contribution categories and transaction history | Implemented in source, including additive Sheets schema migration and opening-balance controls. |
| 5 | Loan, repayment, welfare and general-expense workflows | Core request/review/approval/payment flows are implemented. Interest, fees, eligibility, welfare rules and approval thresholds remain configurable policy work and must be supplied by the cooperative. |
| 6 | Bank alerts, verification, transfers and reversals | Manual bank alert recording, bank-matched postings, paired transfers and compensating reversals are implemented. Mock tests cover contribution verification and transfer/reversal balance restoration; remaining loan/welfare/expense paths still need live workflow tests. |
| 7 | Offline-first queue, audit and backups | IndexedDB queue, idempotent server sync, reconnect/focus retries, best-effort Background Sync, audit log, Drive backup scheduling, owner-operated schema-validated restore, recipient-scoped notifications, announcements and configurable loan due-date reminders are implemented in source. Browser/device behaviour, email authorisation, reminder triggers and Drive restore still need live tests. |
| 8 | Regression tests, documentation and deployment readiness | GitHub Actions passed 44 mocked/source-contract tests for the latest full-workflow source commit. The feature-branch Vercel Preview is READY; the Apps Script backend still requires deployment and live verification. The feature-branch Vercel Preview is READY; its HTML, JavaScript, CSS, manifest and service-worker assets returned HTTP 200. The Apps Script URL is set in frontend configuration, but live endpoint/API testing is not yet confirmed. OAuth remains blank. No merge to main or Production release has occurred. |

## Must remain open before live financial use

- Independently review the transitional iterated salted SHA-256 password hashing and durable revocable session design; consider a dedicated password-hashing service for production.
- Complete a security review, including role combinations, abuse limits, session expiry, concurrency, backups and recovery.
- Test every financial path against a real Apps Script deployment and a non-production Google Sheet.
- Confirm the initial Super Administrator, Apps Script deployment permissions and live endpoint health.
- Configure and test Google OAuth and real-device/offline behaviour.
- Confirm the cooperative's actual loan, welfare, contribution, fee and approval policies before enabling policy-dependent decisions.
- Add receipt/evidence uploads, downloadable receipts and recurring deductions if required. Account recovery, member notifications and period-based exports are now implemented in source.
- Finish usability checks for every member and official workflow.

**Safety status:** this is still a development build. Do not load real member financial data or use it to approve, receive, or disburse real cooperative funds until the open items above are completed.
