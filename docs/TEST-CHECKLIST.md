# Development test checklist

Run these tests only with sample accounts and test data.

## Initial setup
- [ ] Run `setupDatabase()` once and confirm all named sheets and four ledgers are created.
- [ ] Set the initial admin email and temporary password in Script Properties, then run `createInitialAdmin()`.
- [ ] Deploy the Apps Script Web App and configure the frontend API URL.
- [ ] Confirm the frontend is served over HTTPS.

## Authentication and permissions
- [ ] Valid administrator can sign in; incorrect password is rejected.
- [ ] Member cannot call member-list or role-management endpoints.
- [ ] Super Administrator can create a member and assign more than one role.
- [ ] Revoking one role does not revoke the member's other roles.
- [ ] Last active Super Administrator cannot be revoked.
- [ ] Expired or invalid session tokens are rejected.
- [ ] Logout revokes the current durable session.
- [ ] Successful password recovery uses a single-use, expiring email code.
- [ ] Incorrect recovery codes are rate-limited and do not change passwords.
- [ ] Password reset revokes all active sessions.
- [ ] Legacy password hashes upgrade after successful sign-in.

## Membership approval
- [ ] Manual self-registration creates PENDING membership without requiring a staff number.
- [ ] Google sign-in verifies token audience, subject and verified email; unconfigured client ID fails closed.
- [ ] Pending and rejected users cannot access authenticated endpoints.
- [ ] Super Administrator can approve/reject pending applications; applicant cannot approve their own application.
- [ ] Google and manual accounts with duplicate email identities are not silently merged.

## Privacy
- [ ] A member sees only their own transaction history.
- [ ] Ordinary MEMBER accounts do not receive cooperative-wide balances or aggregate financial totals from the API.
- [ ] Accounts with an assigned official role can view only the aggregate totals permitted by their role; individual member transactions remain restricted.
- [ ] Loan Committee-only users see loan requests, not welfare request details.
- [ ] Welfare Officer-only users see welfare requests, not loan request details.
- [ ] Only authorised leadership roles can see bank alerts and ledger summaries.

## Reporting and backups
- [ ] Date-filtered reports calculate a carried-forward opening balance and correct closing balance.
- [ ] CSV export includes summary and transaction details and neutralises spreadsheet formula-injection cells.
- [ ] Ordinary members cannot access financial reports or audit history.
- [ ] Super Administrator and Auditor can view audit history.
- [ ] Manual database backup creates a Drive copy.
- [ ] Daily/weekly backup trigger can be configured by Super Administrator only.
- [ ] Owner-operated restore validates backup sheets/columns and creates a pre-restore snapshot.
- [ ] Restore is tested against a disposable copy before real recovery.
- [ ] Apps Script owner authorises MailApp and verifies reset email delivery.

## Loan repayment reminders
- [ ] Only Super Administrators/Treasurers can configure loan due dates.
- [ ] Only Super Administrators can schedule the daily reminder trigger.
- [ ] Due and overdue reminders are sent to the correct borrower once per configured due date.
- [ ] Paid loans do not receive further reminders.

## Announcements
- [ ] Only Super Administrators can publish or archive announcements.
- [ ] Active members can view published announcements.
- [ ] Expired or archived announcements are hidden.
- [ ] Publishing an announcement notifies active members.

## In-app notifications
- [ ] New membership applications notify Super Administrators only.
- [ ] Membership decisions notify the affected applicant.
- [ ] Loan, welfare, contribution and repayment requests notify the responsible officials.
- [ ] Verification and disbursement outcomes notify the affected member.
- [ ] Members cannot read or mark another member's notifications as read.

## Offline queue
- [ ] Submit a test request while online and confirm it appears as pending.
- [ ] Submit while offline and confirm it remains queued on the device.
- [ ] Reconnect and confirm the request syncs once.
- [ ] Retry the same idempotency key and confirm no duplicate request is created.
- [ ] Reuse an idempotency key with altered data and confirm the backend rejects it.
- [ ] Confirm Background Sync is registered where supported and foreground reconnect/focus retries remain available.
- [ ] Confirm offline requests never change posted balances.

## Configurable setup
- [ ] Super Administrator can add, deactivate and reactivate contribution categories.
- [ ] Members can submit contributions only under active configured categories when categories exist.
- [ ] Super Administrator can set each opening balance before the first posted transaction.
- [ ] Opening balances cannot be edited after a ledger has posted activity.

## Approvals and bank-matched postings
- [ ] Loan Committee can recommend/decline loan requests; unrelated roles cannot.
- [ ] Welfare Officer can recommend/decline welfare requests; unrelated roles cannot.
- [ ] Final approval is independent of applicant and committee reviewer.
- [ ] Approved amount cannot exceed requested amount.
- [ ] Contribution posts only after exact incoming bank reference and amount match.
- [ ] Bank alert recorder cannot verify the same payment.
- [ ] Loan/welfare disbursement requires an exact outgoing bank alert match and sufficient fund balance.
- [ ] Loan repayment is submitted by the member and verified by an authorised officer against an incoming bank alert.
- [ ] Repeated approval, verification or disbursement calls cannot post duplicate transactions.

## Expense, transfer and reversal controls
- [ ] General expense requester cannot approve their own request.
- [ ] Expense disbursement requires a matching outgoing bank alert and sufficient General Expenses balance.
- [ ] Ledger transfer requester cannot approve their own transfer.
- [ ] Ledger transfer posts exactly one debit and one credit of equal amount.
- [ ] A transfer cannot be posted if the source ledger lacks funds.
- [ ] Reversal requester cannot approve their own reversal.
- [ ] Reversal creates compensating entries and preserves original transactions.
- [ ] Reversal of a ledger transfer reverses both paired entries.
- [ ] Loan disbursement reversal is blocked if repayments have occurred.
- [ ] Loan repayment reversal restores the outstanding balance.
- [ ] Duplicate reversal requests cannot cause duplicate postings.

## Bank and ledger controls
- [ ] Bank Alert Officer can record an incoming and outgoing alert.
- [ ] Duplicate bank references are rejected.
- [ ] Recorded alerts remain UNRECONCILED and do not post ledger entries.
- [ ] Members cannot access the ledger summary endpoint.
- [ ] Ledger balances include only POSTED transactions and opening balances.

## Not yet implemented / required before live use
- [ ] Independent security review of the iterated password hashing and durable session architecture.
- [ ] Configurable loan interest/fees, eligibility, welfare rules and high-value approval thresholds.
- [ ] Receipt/evidence uploads and downloadable receipts.
- [ ] External SMS notifications; email delivery depends on Apps Script MailApp quotas and configuration.
- [ ] Recurring deductions.
- [ ] Official bank integration, if the bank supports an approved interface.
- [ ] End-to-end Apps Script runtime, concurrency and recovery tests.
- [ ] Independent security review and actual deployment validation.

## Automated checks

GitHub Actions runs JavaScript syntax checks, source-level security contracts, and mocked Apps Script backend tests for membership approval, privacy restrictions, offline idempotency, bank-matched contributions, paired transfer/reversal balances, password recovery, notifications, announcements, loan reminders and period reports. These mocked checks do not replace testing against a real Google Apps Script deployment and Google Sheets database.
