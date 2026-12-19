# Staff Cooperative Portal

Free-first, offline-capable cooperative management PWA for a school staff cooperative.

## Technology
- Frontend: HTML, CSS, JavaScript and Cloudflare Pages (free tier; private GitHub repository supported)
- Backend: Google Apps Script Web App
- Database: Google Sheets
- Documents: Google Drive (evidence uploads are not yet implemented)
- Offline queue: IndexedDB and Service Worker

## Current development status

A repair branch, `feature/cooperative-stages-1-to-8`, is being used for the next implementation cycle. The first repair removes a duplicate `const roles` declaration in the dashboard renderer and adds a GitHub Actions JavaScript syntax check. These changes are not yet merged into `main` and have not been run against a deployed Apps Script backend.

Implemented (source-level foundation; runtime testing still required):
- Responsive login and member dashboard shell.
- PWA manifest, service worker and IndexedDB request queue.
- Apps Script database initialisation and first administrator bootstrap.
- Login/session foundation, manual pending registration and Google Identity Services sign-in foundation (OAuth client ID configuration required).
- Super Administrator approval/rejection of membership applications.
- Committee recommendation, independent final approval, bank-matched contribution posting, loan/welfare disbursement and verified loan repayment workflows (runtime tests still required).
- Super Administrator member creation and multiple-role assignment/revocation.
- Role-restricted pending request view.
- Manual recording and leadership visibility of bank transaction alerts.
- Role-restricted four-ledger balance view.
- Member-only posted transaction history; cooperative-wide balances and aggregate financial totals are returned only to accounts with an assigned official role (never to ordinary MEMBER accounts).
- Database design, workflow, deployment and test documentation.

Still to build and test:
- Ledger reversal workflow and formal configurable policy/approval thresholds.
- Configurable loan interest/fees, eligibility rules and welfare policy (no values have been invented).
- Configurable contribution categories and recurring deductions.
- Basic officials-only financial reports and audit trail; manual and scheduled Drive database backups.
- Independently approved paired ledger transfers and transaction reversal requests.
- General expense approval and bank-matched posting.
- Officials-only financial reports, audit log and manual/scheduled Google Drive spreadsheet backups.
- Receipt/evidence uploads, account recovery, detailed period reports, ledger reversals, full end-to-end testing and independent security review remain outstanding.

This build still uses a salted SHA-256 password hash and a cache-backed session token; these need stronger production hardening and independent review. It is an **early development build, not production-ready**. Do not use it to operate real cooperative funds or store real member financial data yet.

## Development setup
1. Create a Google Apps Script project at https://script.google.com.
2. Copy `backend/Code.gs` into the Apps Script editor.
3. Run `setupDatabase()` and approve the requested permissions. Save the spreadsheet URL from the execution log.
4. In Apps Script Project Settings → Script Properties, temporarily add `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` (at least 12 characters).
5. Run `createInitialAdmin()`. It clears those temporary properties after creating the account.
6. Deploy as a Web App, executing as the deploying account. Choose the narrowest access setting that supports the cooperative's intended members.
7. Put the deployed Web App URL in `assets/js/config.js`.
8. Follow [the Cloudflare Pages deployment plan](docs/DEPLOYMENT.md). Do not make this repository public to host it.

The Apps Script backend is separate from the frontend host. Keep its source in this repository and copy backend changes into the Apps Script project when updated. Never commit credentials, bank details or private member data.

## Financial safeguards
Offline submissions remain pending until accepted by the server. Offline actions must never approve, verify, post or disburse money. Uploaded receipts are supporting evidence only, not proof of bank settlement. Bank alerts in the current build are manually recorded by the designated Bank Alert Officer; they do not automatically reconcile or post to a ledger. Direct bank integration requires an approved interface from the cooperative's bank.

## Key documents
- [Database design](docs/DATABASE-DESIGN.md)
- [Workflows and controls](docs/WORKFLOWS.md)
- [Deployment plan](docs/DEPLOYMENT.md)
- [Development test checklist](docs/TEST-CHECKLIST.md)
