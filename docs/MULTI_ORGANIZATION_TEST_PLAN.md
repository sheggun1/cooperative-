# Multi-Organisation Development Test Plan

**Environment:** Development branch and a separate test Apps Script project only. Do not use the live cooperative spreadsheet or production deployment for destructive tests.

## Before testing
1. Create a separate Apps Script project for testing and copy the branch's `backend/Code.gs` into it.
2. Create a separate test Google Sheet database by running `setupDatabase()` in that test project.
3. Create a test Super Administrator in that database using the existing setup instructions.
4. Set the test project's `INITIAL_ORGANIZATION_NAME` and optional `INITIAL_ORGANIZATION_CODE` Script Properties before bootstrap. The default code is `COOP001`.
5. Run `setupMultiOrganizationPlatform()`. Confirm it logs a registry URL and organisation code.
6. Deploy the test Apps Script as a test web app, then point only a preview frontend at that test URL. Do not replace the production API URL.

## Core acceptance tests
- [ ] Sign in to the first test organisation using its organisation code and the test Super Administrator credentials.
- [ ] Submit an organisation application using a second email address.
- [ ] Confirm the application appears in the platform administration panel when signed in as the configured platform administrator in the initial organisation.
- [ ] Approve the application. Confirm a separate spreadsheet and Drive folder are created and an invitation email is sent.
- [ ] Confirm the new organisation has its own unique organisation code.
- [ ] Claim the new organisation administrator invitation. Confirm the owner can sign in as SUPER_ADMIN to that organisation.
- [ ] Register a second member in the new organisation and confirm that the member remains pending until that organisation's administrator approves it.
- [ ] Create a test transaction/request in each organisation. Confirm each appears only in its own database.
- [ ] Attempt to use an Organisation A session token with Organisation B's code. The request must fail with an expired/invalid session and must not return data.
- [ ] Attempt to submit a request using Organisation A's token while posting Organisation B's code. Confirm no record is created in either organisation.
- [ ] Queue an offline request in Organisation A, sign out, then sign in to Organisation B. Confirm the queued request is not replayed into Organisation B.
- [ ] Sign back in to Organisation A and confirm its queued request can sync only to Organisation A.
- [ ] Create a manual backup from each organisation and confirm each backup is in that organisation's Drive folder.
- [ ] Confirm additional organisations cannot enable the legacy global scheduled-backup or loan-reminder triggers.
- [ ] Suspend a test organisation and confirm all its existing sessions are revoked and new sign-ins are blocked.
- [ ] Reactivate the suspended test organisation and confirm it can sign in again.
- [ ] Archive a suspended test organisation and confirm it cannot be reactivated.
- [ ] Confirm a tenant administrator cannot list or review platform applications unless they are the configured platform administrator and hold SUPER_ADMIN in the initial organisation.

## Recovery tests
- [ ] Interrupt a test organisation provisioning attempt after the database has been created, then retry the provisioning action. Confirm the same database/folder is reused rather than creating duplicates.
- [ ] Attempt to reuse an already-claimed invitation code. It must fail.
- [ ] Attempt to claim an invitation after its 24-hour expiry. It must fail.
- [ ] Resend an invitation for an approved but unclaimed organisation and confirm the previous invitation no longer works.

## Regression tests
- [ ] Login, logout, password reset, manual registration, Google sign-in, membership approval.
- [ ] Contribution, loan, welfare and repayment request flows.
- [ ] Bank-alert recording and independent payment verification.
- [ ] Expense approval and bank-matched disbursement.
- [ ] Ledger transfer, reversal request and reversal approval.
- [ ] Member/official permissions, notifications, announcements, reports and audit trail.
- [ ] Manual backup and restore on a disposable test tenant.

## Known limits
- These tests must be run against actual Apps Script and separate test spreadsheets; local syntax checks do not prove runtime correctness or tenant isolation.
- Global identity linking and a distinct platform identity service are not implemented.
- Automatic scheduled backups and loan reminders are disabled for additional organisations; use manual backups during the pilot.
- Organisation branding, suspend/reactivate/archive controls and a full platform directory remain outstanding.
