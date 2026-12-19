const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const backend = fs.readFileSync('backend/Code.gs', 'utf8');
const app = fs.readFileSync('assets/js/app.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');

test('manual registration creates a pending member without a staff-number field', () => {
  assert.match(backend, /function register_\(d\)[\s\S]*?status:'PENDING'[\s\S]*?approvalStatus:'PENDING'/);
  assert.match(html, /id="regName"/);
  assert.doesNotMatch(html, /id="staffNo"/);
});

test('Google sign-in verifies the ID token audience and verified email', () => {
  assert.match(backend, /tokeninfo\?id_token=/);
  assert.match(backend, /claims\.aud!==clientId/);
  assert.match(backend, /claims\.email_verified!=='true'/);
  assert.match(backend, /claims\.iss/);
  assert.match(backend, /Number\(claims\.exp\)\*1000<=Date\.now\(\)/);
});

test('membership approval rejects self-approval and only activates approved users', () => {
  assert.match(backend, /You cannot approve or reject your own membership application/);
  assert.match(backend, /approvalStatus:'APPROVED'/);
});

test('ordinary members do not receive cooperative-wide totals or ledger summaries', () => {
  assert.match(backend, /if\(profile_\(u\)\.roles\.some\(r=>r!=='MEMBER'\)\)result\.cooperativeSummary/);
  assert.match(backend, /function ledgerSummary_\(token\)[\s\S]*?requireRole_\(u,\['SUPER_ADMIN','CHAIRMAN','TREASURER','AUDITOR'\]\)/);
});

test('contributions require an incoming exact bank match and independent verifier', () => {
  assert.match(backend, /alert\.direction!=='IN'\|\|Number\(alert\.amount\)!==Number\(r\.amount\)/);
  assert.match(backend, /alert\.recordedBy===actor\.userId/);
});

test('loan and welfare disbursements require an outgoing match and available funds', () => {
  assert.match(backend, /alert\.direction!=='OUT'\|\|Number\(alert\.amount\)!==amount/);
  assert.match(backend, /ledgerBalance_\(ledger\)<amount/);
  assert.match(backend, /r\.approvedBy===actor\.userId/);
});

test('loan repayments are verified by an authorised officer and credited to the borrower', () => {
  assert.match(backend, /requireRole_\(actor,\['SUPER_ADMIN','PAYMENT_VERIFIER'\]\)/);
  assert.match(backend, /memberId:r\.memberId,ledger:LEDGER_NAMES\[1\],direction:'IN',amount,category:'Loan repayment'/);
});

test('ledger transfers create paired entries and cannot be self-approved', () => {
  assert.match(backend, /t\.requestedBy===u\.userId/);
  assert.match(backend, /category:'Ledger transfer'/);
  assert.match(backend, /outTransactionId:outId,inTransactionId:inId/);
});

test('offline submissions use a persistent queue and retry on reconnect', () => {
  assert.match(app, /indexedDB\.open\(DB,1\)/);
  assert.match(app, /window\.addEventListener\('online',online\)/);
  assert.match(app, /async function sync\(\)/);
});

test('official audit and scheduled backup controls exist', () => {
  assert.match(backend, /function auditLog_\(token\)[\s\S]*?requireRole_\(u,\['SUPER_ADMIN','AUDITOR'\]\)/);
  assert.match(backend, /function configureBackup_\(token,d\)/);
  assert.match(backend, /function scheduledBackup_\(\)/);
});

test('general expenses require separate approval and bank-matched disbursement', () => {
  assert.match(backend, /function submitExpense_\(token,d\)/);
  assert.match(backend, /The expense requester cannot approve their own expense/);
  assert.match(backend, /r\.requestType==='EXPENSE'\?LEDGER_NAMES\[3\]/);
});

test('ledger transfers are independently approved and paired', () => {
  assert.match(backend, /function approveLedgerTransfer_\(token,d\)/);
  assert.match(backend, /The person who requested a transfer cannot approve it/);
  assert.match(backend, /outTransactionId:outId,inTransactionId:inId/);
});

test('transaction reversals preserve originals and require independent approval', () => {
  assert.match(backend, /function requestTransactionReversal_\(token,d\)/);
  assert.match(backend, /The reversal requester cannot approve the reversal/);
  assert.match(backend, /reversalOf:t\.transactionId/);
});

test('login has a bounded failed-attempt throttle', () => {
  assert.match(backend, /attempts>=8/);
  assert.match(backend, /cache\.put\(key,String\(attempts\+1\),900\)/);
});

test('general expenses are independently approved before disbursement', () => {
  assert.match(backend, /function submitExpense_\(token,d\)/);
  assert.match(backend, /The expense requester cannot approve their own expense/);
  assert.match(backend, /r\.requestType==='EXPENSE'\?LEDGER_NAMES\[3\]/);
});

test('transaction reversals preserve original entries and require a different approver', () => {
  assert.match(backend, /function requestTransactionReversal_\(token,d\)/);
  assert.match(backend, /The reversal requester cannot approve the reversal/);
  assert.match(backend, /reversalOf:t\.transactionId/);
  assert.match(backend, /reversalTransactionId:id/);
});

test('background sync is registered when supported, with foreground retry fallback', () => {
  assert.match(app, /r\.sync\?\.register\('coop-sync'\)/);
  assert.match(app, /e\.data\?\.type==='COOP_SYNC'/);
  assert.match(backend, /old\.payloadHash!==payloadHash/);
});

test('backup scheduling is restricted to Super Administrators', () => {
  assert.match(backend, /function configureBackup_\(token,d\)[\s\S]*?requireRole_\(u,\['SUPER_ADMIN'\]\)/);
  assert.match(backend, /everyDays\(1\)/);
  assert.match(backend, /everyWeeks\(1\)/);
});

test('contribution categories are administrator-managed and member requests use active types', () => {
  assert.match(backend, /function adminAddContributionType_\(token,d\)/);
  assert.match(backend, /function adminSetContributionType_\(token,d\)/);
  assert.match(backend, /Choose an active contribution category configured by the administrator/);
});

test('opening balances are set only by Super Admin before ledger postings', () => {
  assert.match(backend, /function setLedgerOpeningBalance_\(token,d\)/);
  assert.match(backend, /Opening balance is locked after the first posted transaction/);
});

test('offline contribution requests can collect a category without network access', () => {
  assert.match(app, /You are offline\. Enter the contribution category/);
  assert.match(app, /if\(!navigator\.onLine\)\{await queue\(item\)/);
});

test('ledger transfer request creation is serialised to prevent concurrent duplicates', () => {
  assert.match(backend, /function requestLedgerTransfer_\(token,d\)\{return locked_\(function\(\)\{return requestLedgerTransferUnlocked_\(token,d\);\}\);\}/);
});

test('all exposed financial and membership actions have backend dispatch routes', () => {
  for (const action of ['register','googleLogin','adminReviewMembership','submitRequest','verifyContribution','verifyLoanRepayment','disburseRequest','submitExpense','approveExpense','requestLedgerTransfer','approveLedgerTransfer','requestTransactionReversal','approveTransactionReversal','financialReport','auditLog','createBackup','configureBackup']) {
    assert.ok(backend.includes("case '" + action + "':"), 'missing backend route: ' + action);
  }
});

test('frontend HTML has all required control targets referenced by render', () => {
  for (const id of ['recordBankAlertBtn','refreshAlertsBtn','refreshLedgersBtn','reportBtn','auditBtn','backupBtn','scheduleBackupBtn','setOpeningBtn','requestTransferBtn','requestExpenseBtn','reversibleBtn','refreshReversalsBtn','refreshTransfersBtn']) {
    assert.match(html, new RegExp('id="' + id + '"'), 'missing HTML element: ' + id);
  }
});

test('database inserts follow the actual migrated sheet header order', () => {
  assert.match(backend, /function add_\(n,o\)[\s\S]*?getRange\(1,1,1,s\.getLastColumn\(\)\)[\s\S]*?headers\.map\(k=>o\[k\]/);
});

test('reversals validate paired transfer directions and prevent negative ledger balances', () => {
  assert.match(backend, /originals\.filter\(x=>x\.direction==='IN'\)\.length!==1/);
  assert.match(backend, /originals\.filter\(x=>x\.direction==='OUT'\)\.length!==1/);
  assert.match(backend, /t\.direction==='IN'&&ledgerBalance_\(t\.ledger\)<Number\(t\.amount\)/);
});

test('public membership applications are throttled by email', () => {
  assert.match(backend, /function checkRegistrationThrottle_\(email\)/);
  assert.match(backend, /count>=5/);
  assert.match(backend, /cache\.put\(key,String\(count\+1\),3600\)/);
});


test('financial reports support server-side date filtering and return transaction details', () => {
  assert.match(backend, /function financialReport_\(token,d\)/);
  assert.match(backend, /day\(t\)>=from/);
  assert.match(backend, /day\(t\)<=to/);
  assert.match(backend, /transactions=periodTransactions\.slice/);
  assert.match(backend, /memberContributions/);
  assert.match(backend, /loanAccounts/);
  assert.match(backend, /requestBreakdown/);
  assert.match(app, /kind==='export-financial-report'/);
});
