# Multi-Organization Platform Architecture

## Objective
Evolve the existing Cooperative and Welfare Portal into a multi-organization SaaS-style platform while preserving the existing cooperative workflows and the free-first Apps Script + Sheets + Drive + static frontend stack.

## Non-negotiable safety rules
- No changes to `main`, no merge, and no production deployment without explicit owner approval.
- Existing single-organization data must remain intact and be migrated in place only after a tested backup and explicit migration plan.
- Every organization-scoped read, write, export, report, notification, backup, and file operation must enforce tenant scope on the server.
- Never rely on hidden frontend controls as authorization.
- Never expose one organization's member or financial data to another organization.
- Platform operators and organization administrators are separate security principals/roles.
- Preserve all existing cooperative workflows: contributions, savings, loans, welfare, expenses, approvals, ledger transfers, reversals, bank-alert reconciliation, audit trail, reports, reminders, backups, and offline request queue.

## Product model
1. Platform control plane: organization applications, approval/suspension, platform configuration, organization directory, service status, and platform audit.
2. Organization workspace: each approved organization has its own administrators, members, officials, settings, policies, ledgers, transactions, requests, notifications, reports, and backups.
3. Identity: an email/Google identity may be a member of more than one organization. Organization membership and role assignments are scoped to an organization. A user must select an organization or use its unique organization code before authenticating into that workspace.
4. Organization onboarding: public application -> pending review -> platform approval -> workspace provisioning -> first organization administrator activation -> member registration/approval.
5. Organization lifecycle: PENDING, ACTIVE, SUSPENDED, REJECTED, ARCHIVED. Suspended organizations are read-only for platform support and cannot submit financial operations.
6. Organization profile: legal/display name, unique short code, organization type, country/currency, address, contact details, logo, status, created/approved timestamps, owner/admin identity, database and Drive resource references.
7. Configurable organization policies: contribution categories, loan terms/rates/fees, welfare rules, approval thresholds, financial year, currency, and receipt/report branding. Do not impose invented policy defaults.

## Data isolation recommendation
Use a central platform registry for organization lifecycle and provisioning metadata, with a dedicated spreadsheet database and Drive folder per organization. Keep platform operator identities and organization registry records in the control plane. The backend must resolve an organization from an immutable organization code plus authenticated membership/session, then route all tenant data access to that organization's database. Never accept a client-supplied spreadsheet ID or Drive folder ID.

The current implementation uses a single `COOP_DB_ID` Script Property and generic `rows_`, `add_`, and `update_` helpers. A safe migration therefore requires an explicit database-routing layer and a session model that records organization identity. Do not simply add an organizationId field to the UI or trust a posted organization ID. Avoid mutating a shared Script Property per request: concurrent Apps Script executions could route to the wrong tenant. Database IDs must be resolved server-side from the platform registry and passed through an invocation-scoped context/helper, not persisted as a mutable global property.

## Authentication and authorization
- Organization registration is public but creates only a PENDING organization application.
- Platform Super Admin approves/rejects/suspends organizations.
- Organization Owner/Admin is created/activated only after provisioning and cannot grant platform roles.
- Existing SUPER_ADMIN becomes an organization-scoped administrator; introduce a distinct PLATFORM_SUPER_ADMIN role/identity.
- Membership, roles, sessions, password resets, Google subject links, audit events, and notifications must be organization-scoped.
- Enforce role + organization + record ownership checks in every backend action.
- Prevent cross-organization email collisions from blocking legitimate memberships; model global identity separately from organization memberships.
- Revoke sessions on suspension, role revocation, password reset, and organization access removal.
- Platform support access to tenant records must be exceptional, explicit, audited, and least-privilege; no routine browsing of private financial details.

## Provisioning
1. Validate organization application fields and normalized unique code/name.
2. Create a PENDING registry record only.
3. On platform approval, create a dedicated organization spreadsheet from the canonical schema, provision Drive folder/subfolders, seed default roles and ledger names, and create an organization administrator invitation/activation path.
4. Store resource IDs only in protected server-side registry records.
5. Make provisioning idempotent and recoverable: record each step/status; retries must not create duplicate databases/folders/admins.
6. Never delete an organization database when suspending or archiving it.

## Frontend
- Public landing/sign-in: organization code/name selector, apply-to-use form, organization-specific sign-in, password recovery, Google sign-in.
- Platform console: pending applications, approve/reject, organization directory, suspend/reactivate, provisioning health, platform audit.
- Organization console: existing cooperative dashboard, organization branding/profile/settings, membership/role administration, financial operations and reports.
- Keep existing member and leadership workspaces, adapting labels for associations/unions where appropriate.
- Organization context must be visible in the header and included in offline queue records. Offline requests are bound to the organization and rejected if replayed against another tenant.

## Migration plan
Phase 0 — Inventory and protect: verify current branch, schema, deployment, database ID ownership; create and verify a full backup; keep current single-organization service working.
Phase 1 — Control plane: define platform registry, platform roles, organization application lifecycle, organization code validation, platform audit.
Phase 2 — Tenant database routing: replace direct global database lookup with invocation-scoped tenant repository; add tenant-aware sessions and membership; add strict server-side scope to every data helper.
Phase 3 — Legacy migration: register the existing cooperative as the first organization, map all current records to it, verify row counts and financial totals, and preserve existing users/sessions safely.
Phase 4 — Provisioning: create isolated Sheets/Drive resources for newly approved organizations; test idempotency and failure recovery.
Phase 5 — Frontend: onboarding, organization selection, platform console, organization settings and branded workspaces.
Phase 6 — Security and regression tests: cross-tenant denial tests for every API family, role matrix tests, duplicate email/multiple membership tests, concurrency tests, offline replay tests, backup/restore tests, and all existing cooperative workflow tests.
Phase 7 — Preview deployment and controlled pilot: use test organizations and synthetic data first; no production migration until owner approval.

## Acceptance criteria
- Two test organizations can register and be approved independently.
- Each receives a distinct spreadsheet and Drive folder.
- A member of Organization A cannot read, mutate, export, or infer Organization B records, even by editing API payloads or replaying offline requests.
- The same verified identity can belong to two organizations with separate roles and sessions.
- Platform Super Admin can manage organization lifecycle without being granted automatic access to private tenant financial records.
- Organization Admin cannot view or administer another organization or platform settings.
- Existing cooperative records, balances, permissions, workflows, and backups remain correct after migration.
- No production branch or deployment changes occur until the owner explicitly approves.

## Implementation status (development branch only)

Implemented in `feature/multi-organization-platform`:
- Central registry spreadsheet with `Organizations`, `OrganizationApplications`, `PlatformAudit`, and `PlatformAdmins` tables.
- One-time bootstrap function `setupMultiOrganizationPlatform()` registers the existing `COOP_DB_ID` as the first organisation (default code `COOP001`) and creates a Drive folder for it.
- Public organisation application form and throttled application endpoint.
- Platform approval/rejection flow, a read-only organisation directory with suspend/reactivate/archive controls, separate tenant spreadsheet and Drive folder provisioning, and a 24-hour one-time owner invitation.
- Resumable provisioning state and repeatable role/ledger seeding.
- Owner activation creates the first organisation-scoped SUPER_ADMIN in that tenant.
- Login, Google sign-in, registration, password reset, and all ordinary API actions now resolve the organisation code server-side before tenant data helpers run.
- Tenant data helpers use an invocation-scoped database ID rather than changing a Script Property for each request.
- Offline queue records carry their originating organisation code; sync only replays requests into that same organisation.
- Manual database backups are placed in the relevant organisation Drive folder.
- Automatic backup and loan-reminder scheduling is explicitly blocked for additional organisations until tenant-specific triggers are implemented.

Not yet complete or not yet live-verified:
- Platform administration currently uses the configured platform administrator email plus an active SUPER_ADMIN role in the initial organisation; a fully separate platform identity/role service is still needed.
- Global identity linking across multiple organisations is not implemented. Accounts and Google subject links are tenant-scoped, so a person may have separate accounts in separate organisations.
- Organisation suspend/reactivate/archive controls, organisation branding/settings screens, and a full platform organisation directory are not yet implemented.
- Receipt/evidence file storage and any other future Drive operations must be audited to ensure they always use the active organisation folder.
- Apps Script runtime integration, Google email invitation delivery, real multi-tenant financial workflows, concurrency, and cross-tenant denial tests have not yet been executed against live test spreadsheets.
- Existing production data has not been migrated or modified by this development work. No deployment, merge, or production change has occurred.

**Do not deploy this branch to the live Apps Script project yet.** First take and verify a backup, create a separate test Apps Script project/registry, run the test plan in `MULTI_ORGANIZATION_TEST_PLAN.md`, and verify that all cross-tenant tests pass. The code has passed JavaScript syntax checks, static structure checks, and mocked tenant-routing helper tests only; this is not a security certification.
