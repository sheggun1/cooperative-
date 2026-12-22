# Deployment plan

## Hosting architecture

- **Frontend:** Vercel static hosting, connected to the private GitHub repository `sheggun1/cooperative-`.
- **Backend:** Google Apps Script Web App.
- **Database:** Google Sheets.
- **Documents and scheduled backups:** Google Drive.

Development remains on `feature/cooperative-stages-1-to-8`; `main` has not been changed. The Vercel Preview deployment is built from the feature branch.

## 1. Vercel Preview

- Project: `cooperative-portal`
- Preview URL: https://cooperative-portal-347usp5kt-veehicee.vercel.app
- Branch: `feature/cooperative-stages-1-to-8`
- Commit: `7c59fe4371564fff03ae07a2ecefcf2ac33b6c0b`
- Current deployment state: READY.
- The HTML page and static JavaScript, CSS, manifest and service-worker assets returned HTTP 200 in the deployment check.
- Keep Vercel's production branch set to `main`. Do not merge or deploy Production until explicitly approved.

The repository includes `vercel.json` with security headers and cache rules. No paid Vercel features are required merely to serve this static frontend.

## 2. Apps Script backend

The frontend configuration now contains the Apps Script Web App URL supplied by the cooperative administrator in `assets/js/config.js`. The endpoint itself has not yet passed a live health or end-to-end test from this environment.

In the Apps Script project that owns that URL:

1. Confirm the current project contains the latest repository version of `backend/Code.gs`.
2. Run `setupDatabase()` and approve the requested Google permissions. Preserve the existing spreadsheet; the schema migration is additive.
3. Confirm the initial Super Administrator was created. If it was not, set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` in **Project Settings → Script Properties** (password at least 12 characters), then run `createInitialAdmin()` once. Never share the password in chat. Do not run the function again if the administrator already exists.
4. Deploy the current Apps Script code as a Web App, executing as the cooperative's deploying account. Choose an access setting that permits intended members to reach the endpoint without exposing the spreadsheet.
5. Open the Web App URL and confirm its JSON health response identifies the Cooperative API. Then test registration, pending approval, login, member isolation and a sample contribution using test accounts and a non-production sheet.

If the Apps Script code is updated after this deployment, create a new Apps Script deployment version and verify the URL still points to the intended deployment.

## 3. Google sign-in

Google sign-in is not configured yet. Create a Google Identity Services OAuth **Web application** client, add the exact Preview and eventual Production origins to **Authorised JavaScript origins**, and put the public client ID in `assets/js/config.js` as `GOOGLE_CLIENT_ID`. Also set the corresponding `GOOGLE_CLIENT_ID` Script Property in Apps Script. Never place a client secret in frontend code or GitHub.

## 4. Production readiness

Do not use this development build for real member financial data or live approvals/disbursements yet. Remaining blockers include independent security review of the transitional iterated salted SHA-256 password hashing and durable sessions, live Apps Script tests for every financial workflow, OAuth configuration, real-device/offline tests, and the cooperative's actual loan/welfare/fee/approval policies. Evidence uploads, downloadable receipts and recurring deductions are not implemented.

## Safeguards

- Never commit passwords, OAuth client secrets, bank details or member financial data.
- Do not publish the Google Sheet or its Drive folder.
- Do not migrate to Firebase or another paid service without explicit approval.
- Do not merge to `main` or release Production without explicit approval.


## Recover the existing Super Administrator password

If the initial administrator account exists but its password is not accepted, do not delete the account or run `createInitialAdmin()` again.

1. In the Apps Script project, open **Project Settings → Script Properties**.
2. Add `ADMIN_PASSWORD_RESET_EMAIL` with the exact email of the existing Super Administrator.
3. Add `ADMIN_PASSWORD_RESET` with a new password of at least 12 characters.
4. Save the properties.
5. In the Apps Script editor, select and run `resetSuperAdminPassword()` as the project owner, then complete Google's authorization prompt if shown.
6. Confirm the execution log reports success. The function checks that the email belongs to exactly one active account with the active `SUPER_ADMIN` role, updates only the selected Super Administrator password hash, revokes that account's active sessions, records an audit event, and clears both temporary reset properties after success.
7. Sign in with the new password.

The reset function is a manual Apps Script editor function; it is not exposed as a public API action. If validation fails, it does not clear the temporary properties. Never put the password in GitHub, source code, logs, or chat. This reset does not alter member, ledger, contribution, or transaction records.


## Mail and database recovery authorisation

For password reset emails, run `authorizeMailApp()` once from the Apps Script editor as the script owner and approve the requested MailApp permission. Email delivery remains subject to the owner's Google account and Apps Script daily quotas.

To restore a Google Sheets backup, do not change the database ID casually. First verify the backup spreadsheet in Drive. Set `RESTORE_BACKUP_FILE_ID` to that exact spreadsheet ID in Script Properties, then run `restoreDatabaseFromBackup()` manually as the Apps Script project owner. The function creates a pre-restore copy of the current database and checks the expected sheet/column schema before switching. Perform a test restore using a disposable copy before relying on this procedure for real recovery.
