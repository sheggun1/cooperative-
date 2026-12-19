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
| 7 | Offline-first queue, audit and backups | IndexedDB queue, idempotent server sync, reconnect/focus retries, best-effort Background Sync, audit log and Drive backup scheduling are implemented in source. Browser/device behaviour and Drive triggers still need live tests. |
| 8 | Regression tests, documentation and deployment readiness | GitHub Actions has passed 35 tests on the latest checked feature commit: 27 backend/security source contracts, 4 frontend contracts and 4 mocked Apps Script workflow tests. The front-end now has Vercel static-host configuration, app branding, a PWA install icon, responsive styling, role-aware dashboard navigation, accessible in-app data-entry dialogs and automatic recent-activity loading. GitHub Actions includes frontend DOM/PWA/Vercel contract tests. The Vercel project is linked to the private GitHub repository. A protected Preview deployment has been created from the feature branch for review. No merge to main has occurred; production release still requires review and explicit approval. Preview deployment, Apps Script project configuration, Google OAuth client ID and real-device testing remain outstanding. |

## Must remain open before live financial use

- Replace salted SHA-256 password storage with a production-grade password hashing approach and replace cache-only sessions with a durable, revocable session design.
- Complete a security review, including role combinations, abuse limits, session expiry, concurrency, backups and recovery.
- Test every financial path against a real Apps Script deployment and a non-production Google Sheet.
- Configure and test OAuth, Apps Script Web App access and Vercel Preview/Production deployments.
- Confirm the cooperative's actual loan, welfare, contribution, fee and approval policies before enabling policy-dependent decisions.
- Add receipt/evidence upload, account recovery, member notifications and period-based exports if the cooperative requires them.
- Finish real-device usability checks for every member and official workflow, including dialog validation and accessible navigation.

**Safety status:** this is still a development build. Do not load real member financial data or use it to approve, receive, or disburse real cooperative funds until the open items above are completed.
