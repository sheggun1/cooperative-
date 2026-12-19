# Cooperative workflows and controls

## Membership and roles
A member has one login identity and may have several active roles. Role assignment is a many-to-many relationship. A Super Administrator manages membership and role assignments. Every permission is enforced by the backend, never merely by hiding a screen. A user cannot approve their own request. Where one person holds multiple roles, that must not satisfy an independent second-approver requirement.

## Contributions
Contribution categories are configurable (for example monthly savings, welfare levy, special contribution and other approved categories). A member submits a contribution/payment reference. The designated Payment Verification Officer matches it against actual bank records. The receipt upload alone must never trigger a credit. After verification and any required approval, the backend posts an immutable transaction to the correct ledger and issues a receipt/reference.

## Loans
Member applies with amount, purpose and repayment period. Loan Committee reviews eligibility, savings, existing debt and fund availability, then recommends or declines. The Chairman or other authorised final approver approves within configured limits. Treasurer records disbursement only after online confirmation and bank evidence. Repayments are posted against the loan and Loan Fund. Loan balances are derived from posted disbursements, repayments and approved charges, not browser calculations.

## Welfare
Member submits a welfare request. Welfare Officer reviews it against the policy and recommends a decision. Final approval follows the configured authority/limit. Approved support is posted only after payment is confirmed, against the Welfare Fund.

## Bank alerts and verification
Bank Alert Officer records or imports the bank's actual incoming/outgoing transaction notification. The alert becomes visible to authorised leaders with source, bank reference, amount, date and reconciliation status. Payment Verification Officer separately matches it to the bank statement/account record. For large transactions, Treasurer approval is additionally required before posting. A bank integration is only possible if the cooperative's bank provides an approved API/webhook or supported notification channel.

## Transparency
Members can see only their own personal records and balances. Cooperative-wide balances and aggregate financial totals are restricted to authorised officials. Members cannot see another member's individual contribution amounts, loan details or personal information. Leadership views are permission-scoped and audited.

## Ledgers
Maintain separate Members' Savings & Contributions, Loan Fund, Welfare Fund and General Expenses ledgers. Every entry has direction, amount, date, source, category, reference, actor and status. Ledger transfers are paired, approved entries. Corrections are reversals, never silent edits.

## Offline and sync
The device may queue contribution, loan and welfare requests. Every queued request carries a unique UUID. When online and authenticated, it is submitted to the backend; duplicate UUIDs return the original result rather than creating a second request. Failed items remain queued and visible. Official balances change only after server-side verification/approval/posting. Approvals, bank reconciliation, ledger posting and disbursement are online-only.

## Before live use
Agree written contribution categories, loan interest/fees and eligibility, welfare eligibility, approval thresholds, signatory separation, opening balances, bank account reconciliation responsibility, data retention, backup cadence, member consent and dispute procedures. Test duplicate sync, concurrent submissions, permission boundaries, incorrect passwords, expired sessions, bank mismatch and reversal workflows.