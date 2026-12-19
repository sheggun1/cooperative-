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

## Privacy
- [ ] A member sees only their own transaction history.
- [ ] Ordinary MEMBER accounts do not receive cooperative-wide balances or aggregate financial totals from the API.
- [ ] Accounts with an assigned official role can view only the aggregate totals permitted by their role; individual member transactions remain restricted.
- [ ] Loan Committee-only users see loan requests, not welfare request details.
- [ ] Welfare Officer-only users see welfare requests, not loan request details.
- [ ] Only authorised leadership roles can see bank alerts and ledger summaries.

## Offline queue
- [ ] Submit a test request while online and confirm it appears as pending.
- [ ] Submit while offline and confirm it remains queued on the device.
- [ ] Reconnect and confirm the request syncs once.
- [ ] Retry the same idempotency key and confirm no duplicate request is created.
- [ ] Reuse an idempotency key with altered data and confirm the backend rejects it.
- [ ] Confirm offline requests never change posted balances.

## Bank and ledger controls
- [ ] Bank Alert Officer can record an incoming and outgoing alert.
- [ ] Duplicate bank references are rejected.
- [ ] Recorded alerts remain UNRECONCILED and do not post ledger entries.
- [ ] Members cannot access the ledger summary endpoint.
- [ ] Ledger balances include only POSTED transactions and opening balances.

## Not yet implemented
Final approval stages, payment reconciliation, immutable ledger posting/reversal, loan disbursement and repayment, welfare disbursement, contribution-type administration, account recovery, Drive evidence uploads, automated backups and independent security review must be completed before live use.
