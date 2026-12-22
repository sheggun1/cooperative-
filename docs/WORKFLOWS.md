# Cooperative workflows and controls

## Membership and roles
A member has one login identity and may have several active roles. Role assignment is a many-to-many relationship. Public manual registration and verified Google sign-in create PENDING applications; no staff number is required. A Super Administrator approves or rejects each application. Pending/rejected accounts cannot sign in. A Super Administrator manages membership and role assignments. Every permission is enforced by the backend, never merely by hiding a screen. A user cannot approve their own request. Where one person holds multiple roles, that must not satisfy an independent second-approver requirement.

## Contributions
Contribution categories are configurable by the Super Administrator. The administrator adds and activates categories; members select an active category when submitting a contribution. No fixed category list is assumed. A member submits a contribution/payment reference. The designated Payment Verification Officer matches it against actual bank records. The receipt upload alone must never trigger a credit. After the Payment Verification Officer matches an incoming bank alert by reference and exact amount, the backend posts a transaction to the Members' Savings & Contributions ledger. The alert recorder cannot verify the same transaction. The current build does not yet generate downloadable receipts.

## Loans
Member applies with amount, purpose and repayment period. Loan Committee reviews and recommends or declines. The Chairman or Super Administrator records independent final approval for an amount no greater than requested. The Treasurer records disbursement only when an unreconciled outgoing bank alert matches the approved amount and was recorded by another person; the backend checks the Loan Fund balance before posting. Repayments are posted against the loan and Loan Fund. Outstanding loan balances are maintained and updated server-side from bank-matched disbursements, verified repayments and approved reversals; the browser does not calculate them.

## Welfare
Member submits a welfare request. Welfare Officer reviews it against the policy and recommends a decision. Chairman or Super Administrator records independent final approval. Configurable welfare eligibility and approval thresholds are not yet implemented. Approved support is posted only after an unreconciled outgoing bank alert matches the approved amount and is recorded by another person, against the Welfare Fund.

## Bank alerts and verification
Bank Alert Officer manually records the bank's actual incoming/outgoing transaction notification. The alert becomes visible to authorised leaders with source, bank reference, amount, date and reconciliation status. Payment Verification Officer separately matches it to the bank statement/account record. Configurable high-value approval thresholds are not implemented yet. A bank integration is only possible if the cooperative's bank provides an approved API/webhook or supported notification channel.

## Transparency
Members can see only their own personal records and balances. Cooperative-wide balances and aggregate financial totals are restricted to authorised officials. Members cannot see another member's individual contribution amounts, loan details or personal information. Leadership views are permission-scoped and audited.

## Ledgers
Maintain separate Members' Savings & Contributions, Loan Fund, Welfare Fund and General Expenses ledgers. The Super Administrator records each opening balance before the first posting; the backend locks that field once a ledger has posted activity. Every entry has direction, amount, date, source, category, reference, actor and status. Ledger transfers are paired, approved entries. Corrections are reversals, never silent edits.

## Offline and sync
The device may queue contribution, loan, welfare and loan-repayment requests. Every queued request carries a unique UUID. When online and authenticated, it is submitted to the backend; duplicate UUIDs return the original result rather than creating a second request. Failed items remain queued and visible. Official balances change only after server-side verification/approval/posting. Approvals, bank reconciliation, ledger posting and disbursement are online-only. Background Sync is best-effort and browsers do not guarantee it will run while the app is closed. If the app is closed, the member must reopen it and sign in when connected for the queue to synchronise; offline sign-in after a browser restart is not implemented.

## Authentication, password recovery and sessions

New passwords are stored using salted, iterated SHA-256 with an Apps Script project-secret pepper; existing legacy SHA-256 accounts are upgraded after a successful login. Sessions are stored as token hashes in the Sessions sheet with expiry and revocation timestamps, so logout and password resets can revoke sessions. Password recovery sends a short-lived, single-use code to the account email, limits code attempts, and revokes existing sessions after a successful reset. This is an improvement over cache-only sessions and single-round hashing, but it is not a substitute for an independent security review or a dedicated password-hashing service.

## Loan repayment reminders

The Super Administrator or Treasurer sets a due date and reminder lead time (0–30 days) on each active loan. A Super Administrator can enable the daily Apps Script reminder trigger. The system sends one in-app reminder per configured due date and records that it was sent; overdue loans receive an overdue notice. It does not calculate instalment amounts, interest, fees or a new schedule because those cooperative policies have not yet been supplied. The Treasurer must update the due date after a reminder/payment cycle as required by the agreed policy.

## Announcements

Only Super Administrators can publish or archive cooperative-wide announcements. Active members can view current announcements in the dashboard and receive a recipient-scoped in-app notification. Optional expiry dates remove old announcements from the active list.

## In-app notifications

Member and official notifications are stored per recipient in the Notifications sheet. Membership applications notify Super Administrators; membership decisions notify the applicant; new requests notify the responsible committee or verification roles; committee decisions, final approvals, verified contributions and disbursements notify the affected member; and bank alerts notify authorised leaders. Each signed-in user can view and mark only their own notifications as read. Notifications are in-app only at this stage; email/SMS delivery is not configured.

## Before live use
Agree written contribution categories, loan interest/fees and eligibility, welfare eligibility, approval thresholds, signatory separation, opening balances, bank account reconciliation responsibility, data retention, backup cadence, member consent and dispute procedures. Test duplicate sync, concurrent submissions, permission boundaries, incorrect passwords, expired sessions, bank mismatch and reversal workflows.

## Implemented workflow scope and limitations

The current development branch includes pending membership applications, verified Google token sign-in (requires the cooperative's own Google OAuth client ID), committee recommendation, independent final approval, bank-alert-matched contribution verification, loan/welfare disbursement, and loan repayment verification. Loan interest, fees, eligibility rules, welfare criteria and high-value thresholds remain unconfigured; no policy values are assumed. The current Google token verification uses Google's tokeninfo endpoint and should receive independent security review before production. The app does not yet provide direct bank integration, uploaded evidence, downloadable receipts, date-filtered exports or account recovery. Financial reports and audit history are implemented at a basic level; scheduled/manual spreadsheet backups are implemented in source but need runtime testing.


## General expenses, transfers and reversals

Treasurer or Super Administrator can submit a general expense. Chairman or Super Administrator independently approves it, and a separate Treasurer/Super Administrator records payment only after matching an outgoing bank alert. Ledger transfers require a separate approver, sufficient source balance and paired entries. Transaction corrections use a reversal request and independent approval; original entries remain in the ledger history. Loan disbursement reversals are blocked if repayments or balance changes exist, and loan repayment reversals restore the outstanding principal.

## Reporting, backups and recovery

The Super Administrator can create manual Drive snapshots or schedule daily/weekly copies. A recovery restore is deliberately owner-operated rather than exposed as a dashboard button: the Apps Script project owner sets `RESTORE_BACKUP_FILE_ID` to the exact backup spreadsheet ID in Script Properties and runs `restoreDatabaseFromBackup()` from the Apps Script editor. The function validates required sheets and columns, snapshots the current database first, records the restore in the audit log, switches the active database ID, and clears the one-time restore property. Test restores against a copy before any real recovery.



Financial summaries are restricted to authorised officials. Audit history is visible only to Super Administrators and Auditors. A Super Administrator can create a Drive copy manually or configure daily/weekly scheduled database copies. Backups are copies of the Sheets database; uploaded Drive evidence is not yet implemented.


Reversal safety: the backend verifies that paired transfer entries consist of one equal-value debit and one credit. Before reversing any incoming entry, it checks that the affected ledger still has sufficient available balance; it refuses a reversal that would make a fund negative and requires the fund position to be resolved first.
