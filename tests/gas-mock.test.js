const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');

function gasApp() {
  const properties = new Map(), cache = new Map(), books = new Map();
  let nextId = 0;
  class Range {
    constructor(sheet,row,col,rows=1,cols=1){Object.assign(this,{sheet,row,col,rows,cols});}
    getValues(){return Array.from({length:this.rows},(_,ri)=>Array.from({length:this.cols},(_,ci)=>(this.sheet.data[this.row-1+ri]||[])[this.col-1+ci]??''));}
    setValues(values){values.forEach((r,ri)=>r.forEach((v,ci)=>{const y=this.row-1+ri,x=this.col-1+ci;while(this.sheet.data.length<=y)this.sheet.data.push([]);while(this.sheet.data[y].length<=x)this.sheet.data[y].push('');this.sheet.data[y][x]=v;}));return this;}
    getValue(){return this.getValues()[0][0];}
    setValue(v){this.setValues([[v]]);return this;}
  }
  class Sheet {
    constructor(name){this.name=name;this.data=[];}
    getLastRow(){return this.data.length;}
    getLastColumn(){return this.data[0]?.length||0;}
    appendRow(row){this.data.push(row.slice());}
    getRange(r,c,n=1,m=1){return new Range(this,r,c,n,m);}
    getDataRange(){return new Range(this,1,1,Math.max(1,this.getLastRow()),Math.max(1,this.getLastColumn()));}
    setFrozenRows(){}
  }
  class Spreadsheet {
    constructor(id){this.id=id;this.sheets=new Map();}
    getId(){return this.id;}
    getUrl(){return 'https://sheets.test/'+this.id;}
    getSheetByName(n){return this.sheets.get(n)||null;}
    insertSheet(n){const s=new Sheet(n);this.sheets.set(n,s);return s;}
  }
  const context = {sentEmails:[],
    console,
    Date, Math, JSON, String, Number, Boolean, Object, Array, RegExp, Error,
    PropertiesService:{getScriptProperties(){return {getProperty:k=>properties.get(k)||null,setProperty:(k,v)=>properties.set(k,String(v)),deleteProperty:k=>properties.delete(k)};}},
    CacheService:{getScriptCache(){return {get:k=>cache.get(k)||null,put:(k,v)=>cache.set(k,String(v)),remove:k=>cache.delete(k)};}},
    LockService:{getScriptLock(){return {waitLock(){},releaseLock(){}};}},
    SpreadsheetApp:{create(){const id='sheet-'+(++nextId);const s=new Spreadsheet(id);books.set(id,s);return s;},openById(id){const s=books.get(id);if(!s)throw Error('Unknown spreadsheet '+id);return s;}},
    Utilities:{
      DigestAlgorithm:{SHA_256:'SHA-256'},
      getUuid(){return 'uuid-'+(++nextId)+'-'+crypto.randomBytes(4).toString('hex');},
      formatDate(date,tz,pattern){return date.toISOString().slice(0,10)},
      computeDigest(algo,value){return Array.from(crypto.createHash('sha256').update(String(value)).digest(),b=>b>127?b-256:b);}
    },
    ContentService:{MimeType:{JSON:'application/json'},createTextOutput(content){return {content,setMimeType(){return this;},getContent(){return this.content;}};}},
    MailApp:{sendEmail(message){context.sentEmails.push(message);}},
    Session:{getScriptTimeZone(){return 'UTC';}},
    Logger:{log(){}}
  };
  vm.runInNewContext(fs.readFileSync('backend/Code.gs','utf8'),context,{filename:'Code.gs'});
  context.setupDatabase();
  return {
    context,
    setProperty:(k,v)=>properties.set(k,v),
    post(action,data={},token=''){const out=context.doPost({postData:{contents:JSON.stringify({action,data,token})}});return JSON.parse(out.getContent());}
  };
}

test('Apps Script mock: registration stays pending until Super Administrator approval', () => {
  const app=gasApp();
  app.setProperty('INITIAL_ADMIN_EMAIL','admin@example.test');
  app.setProperty('INITIAL_ADMIN_PASSWORD','AdminPassword123!');
  app.context.createInitialAdmin();
  const admin=app.post('login',{email:'admin@example.test',password:'AdminPassword123!'});
  assert.equal(admin.ok,true);
  const registration=app.post('register',{fullName:'Test Member',email:'member@example.test',phone:'08000000000',password:'MemberPassword123!'});
  assert.equal(registration.ok,true);
  assert.equal(registration.data.status,'PENDING');
  const blocked=app.post('login',{email:'member@example.test',password:'MemberPassword123!'});
  assert.equal(blocked.ok,false);
  const members=app.post('adminListMembers',{},admin.data.token);
  assert.equal(members.ok,true);
  const member=members.data.find(x=>x.email==='member@example.test');
  assert.ok(member);
  const approval=app.post('adminReviewMembership',{memberId:member.memberId,decision:'APPROVE'},admin.data.token);
  assert.equal(approval.ok,true);
  const login=app.post('login',{email:'member@example.test',password:'MemberPassword123!'});
  assert.equal(login.ok,true);
  assert.deepEqual(Array.from(login.data.profile.roles),['MEMBER']);
  assert.equal(Object.hasOwn(login.data.summary,'cooperativeSummary'),false);
  assert.equal(app.post('ledgerSummary',{},login.data.token).ok,false);
  assert.equal(app.post('adminListMembers',{},login.data.token).ok,false);
});

test('Apps Script mock: offline request retries are idempotent and altered payloads are rejected', () => {
  const app=gasApp();
  app.setProperty('INITIAL_ADMIN_EMAIL','admin@example.test');
  app.setProperty('INITIAL_ADMIN_PASSWORD','AdminPassword123!');
  app.context.createInitialAdmin();
  const admin=app.post('login',{email:'admin@example.test',password:'AdminPassword123!'});
  const member=app.post('register',{fullName:'Test Member',email:'member@example.test',password:'MemberPassword123!'});
  const list=app.post('adminListMembers',{},admin.data.token);
  const record=list.data.find(x=>x.email==='member@example.test');
  app.post('adminReviewMembership',{memberId:record.memberId,decision:'APPROVE'},admin.data.token);
  const login=app.post('login',{email:'member@example.test',password:'MemberPassword123!'});
  const request={id:'offline-uuid-1',action:'contribution',amount:2500,category:'Monthly savings',note:'April',createdAt:'2026-12-19T00:00:00.000Z'};
  const first=app.post('submitRequest',request,login.data.token);
  const retry=app.post('submitRequest',request,login.data.token);
  assert.equal(first.ok,true);
  assert.equal(retry.ok,true);
  assert.equal(first.data.requestId,retry.data.requestId);
  const altered=app.post('submitRequest',{...request,note:'Changed'},login.data.token);
  assert.equal(altered.ok,false);
  assert.match(altered.error,/already used for a different request/);
  const own=app.post('myRequests',{},login.data.token);
  assert.equal(own.data.length,1);
});

function setupAdminAndMembers(app, emails) {
  app.setProperty('INITIAL_ADMIN_EMAIL','admin@example.test');
  app.setProperty('INITIAL_ADMIN_PASSWORD','AdminPassword123!');
  app.context.createInitialAdmin();
  const admin=app.post('login',{email:'admin@example.test',password:'AdminPassword123!'});
  const members=[];
  for(let i=0;i<emails.length;i++){
    app.post('register',{fullName:'Test Member '+i,email:emails[i],password:'MemberPassword123!'});
  }
  const list=app.post('adminListMembers',{},admin.data.token);
  for(const email of emails){
    const row=list.data.find(x=>x.email===email);
    app.post('adminReviewMembership',{memberId:row.memberId,decision:'APPROVE'},admin.data.token);
    members.push({email,memberId:row.memberId});
  }
  return {admin:admin.data,members};
}

test('Apps Script mock: incoming bank match posts only to the named member ledger', () => {
  const app=gasApp();
  const {admin,members}=setupAdminAndMembers(app,['one@example.test','two@example.test']);
  app.post('adminAssignRole',{memberId:members[1].memberId,roleName:'PAYMENT_VERIFIER'},admin.token);
  const one=app.post('login',{email:members[0].email,password:'MemberPassword123!'}).data;
  const two=app.post('login',{email:members[1].email,password:'MemberPassword123!'}).data;
  const request=app.post('submitRequest',{id:'contribution-1',action:'contribution',amount:5000,category:'Monthly savings'},one.token);
  assert.equal(request.ok,true,JSON.stringify(request));
  const alert=app.post('recordBankAlert',{direction:'IN',amount:5000,bankReference:'BANK-IN-001'},admin.token);
  assert.equal(alert.ok,true);
  const verified=app.post('verifyContribution',{requestId:request.data.requestId,bankReference:'BANK-IN-001'},two.token);
  assert.equal(verified.ok,true);
  assert.equal(app.post('verifyContribution',{requestId:request.data.requestId,bankReference:'BANK-IN-001'},two.token).ok,false);
  assert.equal(app.post('myTransactions',{},one.token).data.length,1);
  assert.equal(app.post('myTransactions',{},two.token).data.length,0);
  assert.equal(app.post('ledgerSummary',{},one.token).ok,false);
});

test('Apps Script mock: paired ledger transfer and reversal preserve net balances', () => {
  const app=gasApp();
  const {admin,members}=setupAdminAndMembers(app,['treasurer@example.test']);
  app.post('adminAssignRole',{memberId:members[0].memberId,roleName:'TREASURER'},admin.token);
  app.post('setLedgerOpeningBalance',{ledgerName:'General Expenses',amount:10000},admin.token);
  const treasurer=app.post('login',{email:members[0].email,password:'MemberPassword123!'}).data;
  const transfer=app.post('requestLedgerTransfer',{fromLedger:'General Expenses',toLedger:'Welfare Fund',amount:4000,purpose:'Test transfer'},treasurer.token);
  assert.equal(transfer.ok,true);
  const pendingResult=app.post('listLedgerTransfers',{},admin.token);
  assert.equal(pendingResult.ok,true,JSON.stringify(pendingResult));
  const pendingTransfer=pendingResult.data[0];
  assert.ok(pendingTransfer&&pendingTransfer.transferId,JSON.stringify(pendingResult));
  assert.equal(app.post('approveLedgerTransfer',{transferId:pendingTransfer.transferId},admin.token).ok,true);
  let balances=app.post('ledgerSummary',{},admin.token).data;
  assert.equal(balances.find(x=>x.name==='General Expenses').balance,6000);
  assert.equal(balances.find(x=>x.name==='Welfare Fund').balance,4000);
  const posted=app.post('listReversibleTransactions',{},admin.token);
  const transferDebit=posted.data.find(x=>x.category==='Ledger transfer'&&x.direction==='OUT');
  const reversal=app.post('requestTransactionReversal',{transactionId:transferDebit.transactionId,reason:'Correct test transfer'},treasurer.token);
  assert.equal(reversal.ok,true);
  const pending=app.post('listReversalRequests',{},admin.token);
  assert.equal(pending.data.length,1);
  assert.equal(app.post('approveTransactionReversal',{reversalRequestId:pending.data[0].reversalRequestId},admin.token).ok,true);
  balances=app.post('ledgerSummary',{},admin.token).data;
  assert.equal(balances.find(x=>x.name==='General Expenses').balance,10000);
  assert.equal(balances.find(x=>x.name==='Welfare Fund').balance,0);
});

test('Apps Script mock: project-owner recovery resets only an existing active Super Administrator', () => {
  const app=gasApp();
  app.setProperty('INITIAL_ADMIN_EMAIL','admin@example.test');
  app.setProperty('INITIAL_ADMIN_PASSWORD','AdminPassword123!');
  app.context.createInitialAdmin();
  assert.equal(app.post('login',{email:'admin@example.test',password:'WrongPassword123!'}).ok,false);
  app.setProperty('ADMIN_PASSWORD_RESET_EMAIL','admin@example.test');
  app.setProperty('ADMIN_PASSWORD_RESET','NewAdminPassword456!');
  const result=app.context.resetSuperAdminPassword();
  assert.match(result,/reset successfully/);
  assert.equal(app.post('login',{email:'admin@example.test',password:'AdminPassword123!'}).ok,false);
  assert.equal(app.post('login',{email:'admin@example.test',password:'NewAdminPassword456!'}).ok,true);
  assert.equal(app.post('login',{email:'admin@example.test',password:'NewAdminPassword456!'}).ok,true);
  assert.equal(app.context.PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD_RESET'),null);
});


test('Apps Script mock: in-app notifications are private to their intended member or official', () => {
  const app=gasApp();
  app.setProperty('INITIAL_ADMIN_EMAIL','admin@example.test');
  app.setProperty('INITIAL_ADMIN_PASSWORD','AdminPassword123!');
  app.context.createInitialAdmin();
  const admin=app.post('login',{email:'admin@example.test',password:'AdminPassword123!'}).data;
  const registration=app.post('register',{fullName:'Notice Member',email:'notice@example.test',password:'MemberPassword123!'});
  assert.equal(registration.ok,true);
  const adminNotices=app.post('myNotifications',{},admin.token);
  assert.ok(adminNotices.data.some(n=>n.title==='New membership application'));
  const memberRow=app.post('adminListMembers',{},admin.token).data.find(m=>m.email==='notice@example.test');
  app.post('adminReviewMembership',{memberId:memberRow.memberId,decision:'APPROVE'},admin.token);
  const member=app.post('login',{email:'notice@example.test',password:'MemberPassword123!'}).data;
  const notices=app.post('myNotifications',{},member.token);
  const approval=notices.data.find(n=>n.title==='Membership approved');
  assert.ok(approval);
  assert.equal(app.post('markNotificationRead',{notificationId:approval.notificationId},admin.token).ok,false);
  assert.equal(app.post('markNotificationRead',{notificationId:approval.notificationId},member.token).ok,true);
  assert.equal(app.post('myNotifications',{},member.token).data.find(n=>n.notificationId===approval.notificationId).read,true);
});


test('Apps Script mock: password recovery emails a one-time code and revokes existing sessions', () => {
  const app=gasApp();
  app.setProperty('INITIAL_ADMIN_EMAIL','admin@example.test');
  app.setProperty('INITIAL_ADMIN_PASSWORD','AdminPassword123!');
  app.context.createInitialAdmin();
  const first=app.post('login',{email:'admin@example.test',password:'AdminPassword123!'}).data;
  const request=app.post('requestPasswordReset',{email:'admin@example.test'});
  assert.equal(request.ok,true);
  assert.equal(app.context.sentEmails.length,1);
  const emailBody=app.context.sentEmails[0].body;
  const code=(emailBody.match(/code is ([A-Z0-9]{8})/)||[])[1];
  assert.ok(code);
  const changed=app.post('completePasswordReset',{email:'admin@example.test',code,newPassword:'BrandNewPassword789!'});
  assert.equal(changed.ok,true);
  assert.equal(app.post('me',{},first.token).ok,false);
  assert.equal(app.post('login',{email:'admin@example.test',password:'BrandNewPassword789!'}).ok,true);
});


test('Apps Script mock: Super Admin announcements are visible to active members and notify recipients', () => {
  const app=gasApp();
  app.setProperty('INITIAL_ADMIN_EMAIL','admin@example.test');
  app.setProperty('INITIAL_ADMIN_PASSWORD','AdminPassword123!');
  app.context.createInitialAdmin();
  const admin=app.post('login',{email:'admin@example.test',password:'AdminPassword123!'}).data;
  app.post('register',{fullName:'Announcement Member',email:'announcement@example.test',password:'MemberPassword123!'});
  const memberRow=app.post('adminListMembers',{},admin.token).data.find(m=>m.email==='announcement@example.test');
  app.post('adminReviewMembership',{memberId:memberRow.memberId,decision:'APPROVE'},admin.token);
  const member=app.post('login',{email:'announcement@example.test',password:'MemberPassword123!'}).data;
  assert.equal(app.post('adminCreateAnnouncement',{title:'Meeting notice',message:'The cooperative meeting is on Friday.'},member.token).ok,false);
  assert.equal(app.post('adminCreateAnnouncement',{title:'Meeting notice',message:'The cooperative meeting is on Friday.'},admin.token).ok,true);
  assert.equal(app.post('listAnnouncements',{},member.token).data.length,1);
  assert.ok(app.post('myNotifications',{},member.token).data.some(n=>n.title==='Cooperative announcement: Meeting notice'));
  const id=app.post('listAnnouncements',{},admin.token).data[0].announcementId;
  assert.equal(app.post('adminSetAnnouncement',{announcementId:id,active:false},admin.token).ok,true);
  assert.equal(app.post('listAnnouncements',{},member.token).data.length,0);
});


test('Apps Script mock: scheduled loan reminders notify the borrower only once', () => {
  const app=gasApp();
  app.setProperty('INITIAL_ADMIN_EMAIL','admin@example.test');
  app.setProperty('INITIAL_ADMIN_PASSWORD','AdminPassword123!');
  app.context.createInitialAdmin();
  const admin=app.post('login',{email:'admin@example.test',password:'AdminPassword123!'}).data;
  app.post('register',{fullName:'Reminder Member',email:'reminder@example.test',password:'MemberPassword123!'});
  const memberRow=app.post('adminListMembers',{},admin.token).data.find(m=>m.email==='reminder@example.test');
  app.post('adminReviewMembership',{memberId:memberRow.memberId,decision:'APPROVE'},admin.token);
  const member=app.post('login',{email:'reminder@example.test',password:'MemberPassword123!'}).data;
  const dueDate=new Date().toISOString().slice(0,10);
  app.context.add_('Loans',{loanId:'loan-reminder-1',memberId:memberRow.memberId,principal:10000,outstanding:10000,status:'ACTIVE',dueDate,reminderDays:0});
  assert.equal(app.post('listLoanReminders',{},member.token).ok,false);
  assert.equal(app.post('listLoanReminders',{},admin.token).data.length,1);
  app.context.scheduledLoanReminders_();
  app.context.scheduledLoanReminders_();
  const notices=app.post('myNotifications',{},member.token).data.filter(n=>n.title==='Loan repayment reminder');
  assert.equal(notices.length,1);
});


test('Apps Script mock: period report calculates carried-forward opening and closing balances', () => {
  const app=gasApp();
  app.setProperty('INITIAL_ADMIN_EMAIL','admin@example.test');
  app.setProperty('INITIAL_ADMIN_PASSWORD','AdminPassword123!');
  app.context.createInitialAdmin();
  const admin=app.post('login',{email:'admin@example.test',password:'AdminPassword123!'}).data;
  app.context.add_('Transactions',{transactionId:'prior-in',ledger:'General Expenses',direction:'IN',amount:50,status:'POSTED',createdAt:'2026-12-01T10:00:00.000Z'});
  app.context.add_('Transactions',{transactionId:'period-in',ledger:'General Expenses',direction:'IN',amount:25,status:'POSTED',createdAt:'2026-12-02T10:00:00.000Z'});
  app.context.add_('Transactions',{transactionId:'period-out',ledger:'General Expenses',direction:'OUT',amount:10,status:'POSTED',createdAt:'2026-12-03T10:00:00.000Z'});
  const report=app.post('financialReport',{from:'2026-12-02',to:'2026-12-03'},admin.token);
  assert.equal(report.ok,true,JSON.stringify(report));
  const ledger=report.data.summaries.find(x=>x.ledger==='General Expenses');
  assert.equal(ledger.openingBalance,50);
  assert.equal(ledger.credits,25);
  assert.equal(ledger.debits,10);
  assert.equal(ledger.balance,65);
  assert.equal(ledger.transactionCount,2);
  assert.equal(report.data.transactions.length,2);
  assert.ok(Array.isArray(report.data.memberContributions));
  assert.ok(Array.isArray(report.data.loanAccounts));
  assert.ok(Array.isArray(report.data.requestBreakdown));
});
