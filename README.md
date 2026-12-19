# Staff Cooperative Portal

Free-first cooperative management PWA for a school staff cooperative.

## Stack
- Frontend: HTML, CSS, JavaScript, GitHub Pages
- Backend: Google Apps Script Web App
- Database: Google Sheets
- Documents: Google Drive
- Offline queue: IndexedDB and Service Worker

## Setup
1. Create a Google Apps Script project at https://script.google.com.
2. Copy backend/Code.gs into the Apps Script editor.
3. Run setupDatabase() and approve the requested permissions.
4. Run createInitialAdmin() and follow the prompts. Use a strong password of at least 12 characters.
5. Deploy as a Web App, executing as the deploying account. Choose access according to your cooperative's account policy.
6. Put the deployed Web App URL in assets/js/config.js.
7. Enable GitHub Pages from Settings → Pages → Deploy from branch → main → root.
8. Sign in and register members and configure cooperative policies.

The Apps Script backend is separate from GitHub Pages. Keep its source in this repository and copy backend changes into the Apps Script project when updated. Never commit credentials, bank details or private member data.

## Financial safeguards
Offline submissions remain pending until accepted by the server. Offline actions never approve, verify, post or disburse money. Uploaded receipts are supporting evidence, not proof of bank settlement. Bank SMS/email alerts need an official bank integration or manual recording by the designated Bank Alert Officer. Test with sample data before real-money use.