# Staff Cooperative Portal

Free-first, offline-capable cooperative management PWA for a school staff cooperative.

## Technology
- Frontend: HTML, CSS, JavaScript and Cloudflare Pages (free tier; private repository supported)
- Backend: Google Apps Script Web App
- Database: Google Sheets
- Documents: Google Drive (Drive upload workflow is not yet implemented)
- Offline queue: IndexedDB and Service Worker

## Current build status
The first repository foundation is committed: responsive login shell, PWA manifest/service worker, IndexedDB request queue, initial Apps Script database setup, member authentication foundation, request submission endpoint and database design. This is **an early development build, not yet a complete or production-ready financial system**. Leadership approvals, member/role administration, full ledgers, loan and welfare processing, bank alert reconciliation, reports, Drive uploads, password recovery, stronger operational security and end-to-end testing still need implementation.

## Setup for development testing
1. Create a Google Apps Script project at https://script.google.com.
2. Copy backend/Code.gs into the Apps Script editor.
3. Run setupDatabase() and approve the requested permissions. Save the spreadsheet URL shown in the execution log.
4. In Apps Script Project Settings → Script Properties, temporarily add INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD (at least 12 characters).
5. Run createInitialAdmin(). It clears those temporary properties after creating the account.
6. Deploy as a Web App, executing as the deploying account. Choose access according to your cooperative's account policy.
7. Put the deployed Web App URL in assets/js/config.js.
8. Enable GitHub Pages from Settings → Pages → Deploy from branch → main → root.

The Apps Script backend is separate from GitHub Pages. Keep its source in this repository and copy backend changes into the Apps Script project when updated. Never commit credentials, bank details or private member data.

## Financial safeguards to preserve
Offline submissions remain pending until accepted by the server. Offline actions must never approve, verify, post or disburse money. Receipts are supporting evidence only, not proof of bank settlement. Bank SMS/email alerts require an official bank integration or manual recording by the designated Bank Alert Officer. Test with sample data before any real-money use.

## Administrative features in this development stage
The Super Administrator can create member accounts and assign additional roles. Authorised leaders can inspect pending requests and bank alerts; authorised financial leaders can view the four ledger balances. Bank alerts are recorded as unreconciled notifications and do not post financial entries. This build does not yet implement final approvals, bank reconciliation, or ledger posting. Do not use it to operate live cooperative funds until those controls and independent testing are complete.

See [Deployment plan](docs/DEPLOYMENT.md) before publishing.
