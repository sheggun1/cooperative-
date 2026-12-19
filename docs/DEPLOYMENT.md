# Deployment plan

## Hosting architecture

- **Frontend:** Vercel static hosting, connected to the private GitHub repository `sheggun1/cooperative-`.
- **Backend:** Google Apps Script Web App. Vercel does not replace or host this backend.
- **Database:** Google Sheets, accessed only by Apps Script.
- **Documents and scheduled backups:** Google Drive, accessed only by Apps Script.

The repository is being developed on `feature/cooperative-stages-1-to-8`. Keep `main` as the production branch. Vercel can create a Preview Deployment from the feature branch without merging it into `main`.

## 1. Vercel project connection

1. Sign in to Vercel and connect the GitHub account that can access the private repository.
2. Add a project and import `sheggun1/cooperative-`.
3. Set the **Production Branch** to `main`. Do not change it to the feature branch just to preview the work.
4. Framework preset: **Other**.
5. Root directory: repository root (`./`).
6. Build command: leave blank (or use `exit 0` if the dashboard requires one).
7. Output directory: leave blank / repository root. This is a plain HTML, CSS and JavaScript site; it does not need a framework build.
8. A protected **Preview** deployment has been created from `feature/cooperative-stages-1-to-8` for review. Verify branch-specific Git deployment behaviour in Vercel before relying on automatic deployments; the current preview was explicitly deployed to the Preview target.
9. Only after review and explicit approval should the feature branch be merged into `main` for Production.

The repository includes `vercel.json` with basic security headers and cache rules. No paid Vercel features are required merely to serve this static frontend. Choose a paid plan only if you need its additional team, usage or governance features.

## 2. Configure the Google Apps Script backend

The frontend host and backend are separate. A Vercel deployment alone will not make login or financial workflows work.

1. Create or open the cooperative's Apps Script project.
2. Copy the complete `backend/Code.gs` file into the Apps Script editor.
3. Run `setupDatabase()`. It creates new tables and appends missing headers to existing sheets; it does not clear existing rows.
4. In **Project Settings → Script Properties**, set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` (12 or more characters) for first setup only.
5. Run `createInitialAdmin()`. It clears those temporary properties after creating the account. Do not run this again if the initial administrator already exists.
6. Create a Google Identity Services OAuth **Web application** client. Add the exact Vercel Preview and Production origins that will be used to **Authorised JavaScript origins**.
7. Put the client ID in Apps Script Script Properties as `GOOGLE_CLIENT_ID`. The same public client ID goes in `assets/js/config.js` as `GOOGLE_CLIENT_ID`. Never put a client secret in the frontend or repository.
8. Deploy Apps Script as a Web App, executing as the cooperative's deploying account. Choose an access setting that allows intended members to reach the endpoint without exposing the spreadsheet itself.
9. Put the deployed Web App URL in `assets/js/config.js` as `API_URL`.
10. After backend schema updates, copy the updated backend and run `setupDatabase()` again. The migration is additive; do not delete or recreate the spreadsheet.

The first deployment may request Google authorisation for Sheets, Drive, URL Fetch and time-based backup triggers. Review and grant only permissions needed by the cooperative's chosen features.

## 3. Environment configuration

Current frontend configuration is intentionally blank:

```js
window.COOP_CONFIG={API_URL:'',GOOGLE_CLIENT_ID:''};
```

The live Apps Script URL and Google OAuth client ID must be supplied by the cooperative administrator. Do not commit private credentials or client secrets. If separate Preview and Production backend settings are needed, configure them deliberately before enabling member access; never point a public preview at a live financial database.

## 4. Verification before real member data

Use sample accounts and test transactions. Complete every applicable item in `docs/TEST-CHECKLIST.md`, including membership approval, role isolation, bank matching, duplicate sync, independent approvals, transfers, reversals, reports and backups. Confirm ordinary members cannot read cooperative-wide balances or another member's transactions.

The current password hash is salted SHA-256 and sessions are cache-backed. These need stronger production hardening and independent security review. Background Sync is best-effort; offline sign-in after a browser restart is not supported. Do not use this development build to operate real cooperative funds until these limitations and all runtime tests are addressed.

## Deployment safeguards

- Never commit credentials, client secrets, bank details or real member data.
- Do not publish the Google Sheet or its Drive folder.
- Do not migrate to Firebase or another paid service without explicit approval.
- No Vercel or Apps Script deployment is performed by a GitHub source change alone.
