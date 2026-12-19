# Deployment plan

## Current state

The implementation is on `feature/cooperative-stages-1-to-8`. It has not been merged into `main`, deployed to Google Apps Script, or published to Cloudflare Pages. Keep `main` unchanged until the branch has been reviewed and the remaining security work is accepted.

## 1. Review and merge

1. Review the feature branch and its GitHub Actions checks.
2. Merge only after the cooperative approves the changes.
3. Do not deploy the old `main` branch and assume it contains these features.

## 2. Google Apps Script backend

1. Create or open the cooperative's Apps Script project.
2. Copy the complete `backend/Code.gs` file into the project, replacing the old backend source.
3. Run `setupDatabase()`. It creates new tables and appends missing headers to existing sheets; it does not clear existing rows.
4. In **Project Settings → Script Properties**, set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` (12 or more characters) for the first setup only.
5. Run `createInitialAdmin()`. The temporary setup properties are cleared after the account is created. Do not run this again if the initial administrator already exists.
6. Create a Google Identity Services OAuth **Web application** client. Add the eventual Cloudflare Pages origin to its authorised JavaScript origins.
7. Put that client ID in Apps Script Script Properties as `GOOGLE_CLIENT_ID`. The same public client ID must be placed in `assets/js/config.js` as `GOOGLE_CLIENT_ID`. Do not put a client secret in the frontend or repository.
8. Deploy the Apps Script project as a Web App, executing as the cooperative's deploying account. Choose an access setting that allows intended members to reach the endpoint without exposing the spreadsheet itself.
9. Copy the deployed Web App URL into `assets/js/config.js` as `API_URL`.
10. When backend schema code changes later, copy the updated backend and run `setupDatabase()` again. The migration is additive; do not delete or recreate the spreadsheet.

The first deployment may request Google authorisation for Sheets, Drive, URL Fetch and time-based backup triggers. Review and grant only the permissions needed for the cooperative's chosen features.

## 3. Cloudflare Pages frontend (free-first)

The repository is private. Do not make it public just to use GitHub Pages.

1. Open **Workers & Pages** in the cooperative's Cloudflare account.
2. Create a Pages project and import the private GitHub repository `sheggun1/cooperative-`.
3. Select `main` as the production branch after the reviewed feature branch has been merged.
4. For this plain HTML/CSS/JavaScript project, use build command `exit 0` and output directory `.` (repository root).
5. Deploy and note the generated `pages.dev` origin.
6. Add that exact origin to the Google OAuth Web client authorised JavaScript origins.
7. Confirm `assets/js/config.js` contains the Apps Script Web App URL and the matching Google client ID before inviting members.

No paid hosting plan is required for this basic static frontend deployment. Check current provider limits before scaling; do not approve paid upgrades without explicit agreement.

## 4. Verification before any real member data

Use sample accounts and test transactions. Complete every applicable item in `docs/TEST-CHECKLIST.md`, including membership approval, role isolation, bank matching, duplicate sync, independent approvals, transfers, reversals, reports and backups. Confirm that ordinary members cannot read cooperative-wide balances or another member's transactions.

The current password hash is salted SHA-256 and sessions are cache-backed. These need stronger production hardening and independent security review. Background Sync is best-effort; offline sign-in after a browser restart is not supported. Do not use this prototype to operate real cooperative funds until these limitations and all runtime tests are addressed.

## Deployment safeguards

- Never commit credentials, client secrets, bank details or real member data.
- Do not publish the Google Sheet or its Drive folder.
- Do not migrate to Firebase, paid hosting or a paid service without explicit approval.
- No Apps Script or Cloudflare deployment has been performed by this branch automation.
