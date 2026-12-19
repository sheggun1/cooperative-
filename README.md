# Staff Cooperative Portal

Free-first, offline-capable cooperative management PWA for a school staff cooperative.

## Technology
- Frontend: HTML, CSS, JavaScript and Vercel static hosting (private GitHub repository)
- Backend: Google Apps Script Web App
- Database: Google Sheets
- Documents: Google Drive (evidence uploads are not yet implemented)
- Offline queue: IndexedDB and Service Worker

## Current development status

Development is taking place on the separate branch `feature/cooperative-stages-1-to-8`. The branch includes implementation and source-level checks; `main` remains untouched. GitHub Actions checks frontend, backend and service-worker JavaScript syntax, then runs source-level security contract tests and mocked Apps Script backend tests covering registration approval, privacy boundaries, idempotent offline submissions, bank-matched contribution posting, and paired ledger transfer/reversal balances. The backend has not been deployed to Apps Script and no live end-to-end tests have been performed.

Implemented in source (runtime testing still required):
- Manual self-registration and Google sign-in foundation; both require Super Administrator approval and no staff number.
- Super Administrator member approval/rejection, member creation and multiple-role assignment/revocation.
- Four separate ledgers with audited opening-balance setup.
- Super Administrator-managed contribution categories.
- Committee recommendation, independent final approval, bank-matched contribution verification, loan/welfare disbursement and verified loan repayments.
- General expense request, independent approval and bank-matched posting.
- Independently approved paired ledger transfers.
- Transaction reversal requests with compensating entries and safeguards for loans/transfers.
- Officials-only financial summaries, reports and audit history.
- Manual and scheduled Google Drive spreadsheet backups.
- Member-only transaction, request and loan history.
- Responsive dashboard navigation, accessible in-app data-entry dialogs and automatic recent-activity loading.
- Offline IndexedDB queue for contribution, loan, welfare and repayment requests; contribution categories can be entered offline and are validated on the server at sync time. Idempotent server processing, reconnect/focus retries, manual sync and Background Sync registration where supported. Offline approvals and offline sign-in after a browser restart are not supported; queued work syncs after the member reconnects and signs in.

Still to build or complete:
- Stronger password hashing/session architecture, account recovery and independent security review.
- Configurable loan interest/fees, eligibility rules, welfare policy and approval thresholds; no values have been invented.
- Receipt/evidence uploads, downloadable receipts, detailed date-filtered reports/exports and recurring deductions.
- Direct bank integration (only possible through an approved bank interface).
- Full Apps Script runtime, concurrency, recovery and end-to-end tests.
- Live Apps Script and Cloudflare Pages deployment, which require the cooperative's own configuration and account authorisation.

This build still uses a salted SHA-256 password hash and a cache-backed session token; these need stronger production hardening and independent review. It is an **early development build, not production-ready**. Do not use it to operate real cooperative funds or store real member financial data yet.

## Development setup
1. Create a Google Apps Script project at https://script.google.com.
2. Copy `backend/Code.gs` into the Apps Script editor.
3. Run `setupDatabase()` and approve the requested permissions. Save the spreadsheet URL from the execution log. After later backend schema updates, run `setupDatabase()` again; it appends missing headers without clearing existing rows.
4. In Apps Script Project Settings → Script Properties, temporarily add `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` (at least 12 characters).
5. Run `createInitialAdmin()`. It clears those temporary properties after creating the account.
6. Deploy as a Web App, executing as the deploying account. Choose the narrowest access setting that supports the cooperative's intended members.
7. Put the deployed Web App URL in `assets/js/config.js`.
8. Follow [the Vercel deployment plan](docs/DEPLOYMENT.md). Do not make this repository public to host it.

The Apps Script backend is separate from the frontend host. Keep its source in this repository and copy backend changes into the Apps Script project when updated. Never commit credentials, bank details or private member data.

## Financial safeguards
Offline submissions remain pending until accepted by the server. Offline actions must never approve, verify, post or disburse money. Uploaded receipts are supporting evidence only, not proof of bank settlement. Bank alerts in the current build are manually recorded by the designated Bank Alert Officer; they do not automatically reconcile or post to a ledger. Direct bank integration requires an approved interface from the cooperative's bank.

## Key documents
- [Database design](docs/DATABASE-DESIGN.md)
- [Workflows and controls](docs/WORKFLOWS.md)
- [Deployment plan](docs/DEPLOYMENT.md)
- [Development test checklist](docs/TEST-CHECKLIST.md)
- [Eight-stage implementation tracker](docs/STAGE-STATUS.md)
