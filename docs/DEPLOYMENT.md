# Deployment plan

## Frontend hosting: Cloudflare Pages (free tier)
The source repository is private. GitHub Pages on GitHub Free is limited to public repositories, and GitHub Pages is not intended for sites handling passwords or financial transactions. Do not make this repository public just to enable GitHub Pages.

Cloudflare Pages supports private GitHub repositories and offers a free plan. Connect the GitHub repository from the Cloudflare dashboard:
1. Open Workers & Pages and create a Pages project.
2. Choose Import an existing Git repository and authorise access only to this repository.
3. Select `sheggun1/cooperative-` and production branch `main`.
4. For this plain HTML/CSS/JS app, use build command `exit 0` and output directory `.` (repository root).
5. Deploy and copy the generated `pages.dev` address into your deployment notes.

Do not add Cloudflare API tokens or Google credentials to the repository. No paid plan is required for the basic static frontend deployment; check current provider limits before scaling.

## Backend: Google Apps Script
The backend remains a separate Apps Script Web App. Keep execution as the deploying cooperative account and choose the narrowest access setting that allows intended members to use it. Do not publish the spreadsheet or Drive folder. Add the deployed Web App URL to `assets/js/config.js` only after deployment.

## Before member data
Use test accounts and sample transactions first. Confirm HTTPS, manual and Google registration, membership approval, role checks, duplicate sync handling, bank-matched posting, paired transfers, access restrictions and Drive backups. Run the security-contract CI checks, then perform end-to-end tests with sample accounts. This prototype is not approved for live financial operation yet.
