# Staff Cooperative Portal

Free-first, offline-capable cooperative management PWA for a school staff cooperative.

## Technology
- Frontend: HTML, CSS, JavaScript and Vercel static hosting (private GitHub repository)
- Backend: Google Apps Script Web App
- Database: Google Sheets
- Documents: Google Drive (evidence uploads are not yet implemented)
- Offline queue: IndexedDB and Service Worker

## Current development status

Development is taking place on the separate branch `feature/cooperative-stages-1-to-8`; `main` remains untouched. The Apps Script Web App URL supplied by the cooperative administrator is configured in `assets/js/config.js`. A Vercel Preview deployment from the feature branch is READY, and the deployed HTML, JavaScript, CSS, manifest and service-worker assets returned HTTP 200. The backend URL has not yet passed a live API health or end-to-end test. Google OAuth is not configured.

GitHub Actions validates frontend/backend/service-worker JavaScript syntax and runs source-level security contracts plus mocked Apps Script workflow tests. The latest completed full-workflow CI run passed 44 tests. The feature branch has a READY Vercel Preview; this does not mean the Apps Script backend has been deployed or live-tested.

## Implemented in source (runtime testing still required)

- Manual self-registration and Google sign-in foundation; both require Super Administrator approval and no staff number.
- Super Administrator member approval/rejection, member creation and multiple-role assignment/revocation.
- Four separate ledgers with audited opening-balance setup.
- Super Administrator-managed contribution categories.
- Committee recommendation, independent final approval, bank-matched contribution verification, loan/welfare disbursement and verified loan repayments.
- General expense request, independent approval and bank-matched posting.
- Independently approved paired ledger transfers.
- Transaction reversal requests with compensating entries and safeguards for loans/transfers.
- Officials-only financial summaries, date-filtered ledger reports with transaction detail, CSV export and audit history.
- Manual and scheduled Google Drive spreadsheet backups, plus an owner-operated schema-validated restore procedure.
- Member-only transaction, request and loan history.
- Account recovery using expiring email codes, iterated salted password hashes and durable revocable sessions (independent security review still required).
- Recipient-scoped in-app notifications for membership, requests, verification, disbursement and bank alerts.
- Super Administrator-published announcements with optional expiry and member notifications.
- Treasurer-configured loan due-date reminders, without inventing repayment or interest policies.
- Responsive dashboard navigation, accessible in-app data-entry dialogs and automatic recent-activity loading.
- Offline IndexedDB queue for contribution, loan, welfare and repayment requests; idempotent server sync, reconnect/focus retries, manual sync and best-effort Background Sync. Offline approvals and offline sign-in after a browser restart are not supported.

## Still to build or complete

- Configurable loan interest/fees, eligibility rules, welfare policy and approval thresholds; no values have been invented.
- Receipt/evidence uploads, downloadable receipts and recurring deductions.
- Direct bank integration (only possible through an approved bank interface).
- Full Apps Script runtime, concurrency, recovery and end-to-end tests.
- Google OAuth setup and real-device/offline verification.

This is an **early development build, not production-ready**. Do not use it to operate real cooperative funds or store real member financial data yet.

## Development setup

1. Open the cooperative's Google Apps Script project and ensure it contains `backend/Code.gs`.
2. Run `setupDatabase()` and approve the requested permissions. Preserve the existing spreadsheet; schema updates are additive.
3. Confirm the initial Super Administrator was created. If not, set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` (12+ characters) in Apps Script Project Settings → Script Properties and run `createInitialAdmin()` once. Never share the password.
4. Deploy the current Apps Script code as a Web App with access appropriate for the cooperative.
5. Configure a Google Identity Services OAuth Web client when Google sign-in is needed; never put a client secret in frontend code.
6. Follow [the Vercel deployment plan](docs/DEPLOYMENT.md). The Preview is for review only; do not merge to `main` or release Production without explicit approval.

Never commit credentials, bank details or private member data.

## Financial safeguards

Offline submissions remain pending until accepted by the server. Offline actions must never approve, verify, post or disburse money. Uploaded receipts are supporting evidence only, not proof of bank settlement. Bank alerts in the current build are manually recorded by the designated Bank Alert Officer; they do not automatically reconcile or post to a ledger. Direct bank integration requires an approved interface from the cooperative's bank.

## Key documents

- [Database design](docs/DATABASE-DESIGN.md)
- [Workflows and controls](docs/WORKFLOWS.md)
- [Deployment plan](docs/DEPLOYMENT.md)
- [Development test checklist](docs/TEST-CHECKLIST.md)
- [Eight-stage implementation tracker](docs/STAGE-STATUS.md)
