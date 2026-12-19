# Cooperative database design

Sheets are central tables. Every row uses stable IDs and timestamps. Financial records should be changed through the backend, not edited manually during normal operations.

## Tables
Members, Users, Roles, UserRoles, ContributionTypes, Requests, Transactions, Ledgers, BankAlerts, Approvals, Loans, Repayments, WelfareCases, Transfers, AuditLog, SyncInbox and Settings. Existing Sheets receive new columns at the end when setupDatabase() is rerun; existing rows are not reset.

## Four separate ledgers
1. Members' Savings & Contributions
2. Loan Fund
3. Welfare Fund
4. General Expenses

Transfers between ledgers use a pending request, independent approval and paired entries. The backend checks available source balance before posting. Posted entries are immutable; corrections use reversals linked to the original entry.

## Roles
A user can hold multiple roles: SUPER_ADMIN, CHAIRMAN, TREASURER, SECRETARY, LOAN_COMMITTEE, WELFARE_OFFICER, PAYMENT_VERIFIER, BANK_ALERT_OFFICER, AUDITOR and MEMBER. Role permissions must be checked on the server. A person cannot approve their own request; high-value transactions need independent approval.

## Privacy and audit
Members see their own transactions and personal balances. Other members' individual contributions remain private. Cooperative-wide balances and aggregate financial totals are returned only to accounts assigned an official role; ordinary MEMBER accounts do not receive these figures from the API and do not see the officials-only dashboard panel. Bank alert entry and payment verification are separate duties. Receipts are not proof of bank settlement. Record role changes, approvals, verifications, postings and reversals in the audit log.

## Offline rules
Offline requests are queued in IndexedDB with UUID idempotency keys. The server rejects duplicate keys. Offline requests do not affect official balances. Approvals, verification, posting and disbursement require an online server-confirmed action.

## Current implementation notes

Membership records include approval status and Google subject identifier. Requests retain bank references, committee reviewer, final approver, disbursement actor, approved amount and linked ledger transaction ID. Transfers retain both paired transaction IDs. The current schema is created/migrated by `setupDatabase()` without deleting existing rows. Do not manually rename headers.


**Migration safety:** `setupDatabase()` appends missing columns to existing sheets. Record insertion reads the actual header row and writes values in that order, so existing column order remains valid after an additive migration. Existing rows are not cleared or rewritten.
