/* Cooperative API v0.1.0. Run setupDatabase(), then createInitialAdmin(). */
const V='0.2.0', SESSION_SECONDS=21600;
const T={Members:['memberId','staffNo','fullName','email','phone','status','joinedAt','approvalStatus','approvedAt','approvedBy','rejectionReason'],Users:['userId','memberId','email','passwordHash','passwordSalt','passwordVersion','status','lastLoginAt','googleSub'],Roles:['roleId','roleName','description','active'],UserRoles:['userId','roleId','assignedBy','assignedAt','active'],Requests:['requestId','memberId','requestType','amount','category','purpose','status','createdAt','idempotencyKey','bankReference','repaymentMonths','loanId','reviewedBy','approvedBy','disbursedBy','reviewNote','approvedAmount','ledgerTransactionId','requestedBy'],Transactions:['transactionId','memberId','ledger','direction','amount','category','reference','status','createdAt','verifiedBy','approvedBy','reversalOf','reversalTransactionId'],Ledgers:['ledgerId','ledgerName','openingBalance','active'],BankAlerts:['alertId','direction','amount','bankReference','narration','transactionDate','recordedBy','evidenceFileId','reconciliationStatus'],Approvals:['approvalId','requestId','stage','decision','actorId','note','createdAt'],Loans:['loanId','memberId','principal','interestRate','termMonths','approvedAmount','outstanding','status','disbursementTransactionId','dueDate','reminderDays','reminderSentAt'],Repayments:['repaymentId','loanId','amount','transactionId','paymentDate','reversalTransactionId'],WelfareCases:['caseId','memberId','amountRequested','reason','status','decision'],AuditLog:['eventId','actorId','action','entityType','entityId','beforeJson','afterJson','createdAt'],SyncInbox:['idempotencyKey','memberId','payloadHash','result','receivedAt'],Settings:['key','value','updatedBy','updatedAt'],Transfers:['transferId','fromLedger','toLedger','amount','purpose','status','requestedBy','approvedBy','createdAt','postedAt','outTransactionId','inTransactionId'],ReversalRequests:['reversalRequestId','transactionId','reason','status','requestedBy','approvedBy','createdAt','postedAt','reversalTransactionId'],ContributionTypes:['typeId','name','active','createdBy','createdAt'],Notifications:['notificationId','userId','audienceRole','title','message','entityType','entityId','createdAt','readAt'],Sessions:['sessionId','userId','tokenHash','createdAt','expiresAt','revokedAt'],PasswordResets:['resetId','userId','email','codeHash','salt','expiresAt','attempts','usedAt','createdAt'],Announcements:['announcementId','title','message','createdBy','createdAt','expiresAt','active']};
const ROLE_NAMES=['SUPER_ADMIN','CHAIRMAN','TREASURER','SECRETARY','LOAN_COMMITTEE','WELFARE_OFFICER','PAYMENT_VERIFIER','BANK_ALERT_OFFICER','AUDITOR','MEMBER'];
const LEDGER_NAMES=["Members' Savings & Contributions",'Loan Fund','Welfare Fund','General Expenses'];
function doGet(){return out({ok:true,app:'Staff Cooperative API',version:V});}
// Apps Script gives each web-app execution its own global runtime. This variable is
// deliberately execution-local; never use Script Properties as request-scoped tenant routing.
var REQUEST_DB_ID = '';
function doPost(e){
  try {
    const body=JSON.parse(e&&e.postData&&e.postData.contents||'{}'), d=body.data||{};
    let data;
    if(body.action==='applyOrganization'){
      data=locked_(function(){return applyOrganization_(d);});
      return out({ok:true,data});
    }
    REQUEST_DB_ID=resolveOrganizationDatabase_(String(body.organizationCode||d.organizationCode||''));
    switch(body.action){
      case 'claimOrganizationAdmin': data=locked_(function(){return claimOrganizationAdmin_(d);}); break;
      case 'platformListApplications': data=platformListApplications_(body.token); break;
      case 'platformReviewApplication': data=locked_(function(){return platformReviewApplication_(body.token,d);}); break;
      case 'platformResendOwnerInvite': data=locked_(function(){return platformResendOwnerInvite_(body.token,d);}); break;
      case 'platformListOrganizations': data=platformListOrganizations_(body.token); break;
      case 'platformSetOrganizationStatus': data=locked_(function(){return platformSetOrganizationStatus_(body.token,d);}); break;
      case 'login': data=login_(d); break;
       case 'requestPasswordReset': data=requestPasswordReset_(d); break;
       case 'completePasswordReset': data=completePasswordReset_(d); break;
      case 'register': data=register_(d); break;
      case 'googleLogin': data=googleLogin_(d); break;
      case 'adminReviewMembership': data=adminReviewMembership_(body.token,d); break;
      case 'logout': data=logout_(body.token); break;
      case 'me': {const u=auth_(body.token);data={profile:profile_(u),summary:summary_(u)};break;}
      case 'submitRequest': data=submit_(body.token,d); break;
      case 'myTransactions': data=myTransactions_(body.token); break;
       case 'myNotifications': data=myNotifications_(body.token); break;
       case 'markNotificationRead': data=markNotificationRead_(body.token,d); break;
       case 'listAnnouncements': data=listAnnouncements_(body.token); break;
       case 'adminCreateAnnouncement': data=adminCreateAnnouncement_(body.token,d); break;
       case 'adminSetAnnouncement': data=adminSetAnnouncement_(body.token,d); break;
       case 'listLoanReminders': data=listLoanReminders_(body.token); break;
       case 'setLoanReminder': data=setLoanReminder_(body.token,d); break;
       case 'configureLoanReminders': data=configureLoanReminders_(body.token); break;
      case 'myRequests': data=myRequests_(body.token); break;
      case 'myLoans': data=myLoans_(body.token); break;
      case 'listContributionTypes': data=listContributionTypes_(body.token); break;
      case 'adminListContributionTypes': data=adminListContributionTypes_(body.token); break;
      case 'adminAddContributionType': data=adminAddContributionType_(body.token,d); break;
      case 'adminSetContributionType': data=adminSetContributionType_(body.token,d); break;
      case 'verifyLoanRepayment': data=verifyLoanRepayment_(body.token,d); break;
      case 'adminListMembers': data=adminListMembers_(body.token); break;
      case 'adminCreateMember': data=adminCreateMember_(body.token,d); break;
      case 'adminAssignRole': data=adminAssignRole_(body.token,d); break;
      case 'adminRevokeRole': data=adminRevokeRole_(body.token,d); break;
      case 'leaderListRequests': data=leaderListRequests_(body.token); break;
      case 'reviewRequest': data=reviewRequest_(body.token,d); break;
      case 'approveRequest': data=approveRequest_(body.token,d); break;
      case 'submitExpense': data=submitExpense_(body.token,d); break;
      case 'approveExpense': data=approveExpense_(body.token,d); break;
      case 'verifyContribution': data=verifyContribution_(body.token,d); break;
      case 'disburseRequest': data=disburseRequest_(body.token,d); break;
      case 'recordBankAlert': data=recordBankAlert_(body.token,d); break;
      case 'leaderListBankAlerts': data=leaderListBankAlerts_(body.token); break;
      case 'ledgerSummary': data=ledgerSummary_(body.token); break;
      case 'setLedgerOpeningBalance': data=setLedgerOpeningBalance_(body.token,d); break;
      case 'financialReport': data=financialReport_(body.token,d); break;
      case 'auditLog': data=auditLog_(body.token); break;
      case 'createBackup': data=createBackup_(body.token); break;
      case 'configureBackup': data=configureBackup_(body.token,d); break;
      case 'requestLedgerTransfer': data=requestLedgerTransfer_(body.token,d); break;
      case 'listLedgerTransfers': data=listLedgerTransfers_(body.token); break;
      case 'approveLedgerTransfer': data=approveLedgerTransfer_(body.token,d); break;
      case 'listReversibleTransactions': data=listReversibleTransactions_(body.token); break;
      case 'requestTransactionReversal': data=requestTransactionReversal_(body.token,d); break;
      case 'listReversalRequests': data=listReversalRequests_(body.token); break;
      case 'approveTransactionReversal': data=approveTransactionReversal_(body.token,d); break;
      default: throw Error('Unsupported action.');
    }
    return out({ok:true,data});
  } catch(err) { return out({ok:false,error:String(err.message||err)}); }
  finally { REQUEST_DB_ID=''; }
}
function out(x){return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);}
function setupDatabase(){let p=PropertiesService.getScriptProperties(),id=p.getProperty('COOP_DB_ID'),ss=id?SpreadsheetApp.openById(id):SpreadsheetApp.create('Staff Cooperative Database');p.setProperty('COOP_DB_ID',ss.getId());Object.keys(T).forEach(n=>{let s=ss.getSheetByName(n)||ss.insertSheet(n);if(!s.getLastRow())s.appendRow(T[n]);else{const h=s.getRange(1,1,1,s.getLastColumn()).getValues()[0].map(String),missing=T[n].filter(k=>!h.includes(k));if(missing.length)s.getRange(1,s.getLastColumn()+1,1,missing.length).setValues([missing]);}s.setFrozenRows(1);});const roleSh=ss.getSheetByName('Roles');const existing=rows_('Roles');ROLE_NAMES.forEach(n=>{if(!existing.some(r=>r.roleName===n))add_('Roles',{roleId:uid_(),roleName:n,description:n.replace(/_/g,' '),active:true});});LEDGER_NAMES.forEach(n=>{if(!rows_('Ledgers').some(r=>r.ledgerName===n))add_('Ledgers',{ledgerId:uid_(),ledgerName:n,openingBalance:0,active:true});});Logger.log('Database ready: '+ss.getUrl());return ss.getUrl();}
function createInitialAdmin(){const props=PropertiesService.getScriptProperties(),email=String(props.getProperty('INITIAL_ADMIN_EMAIL')||'').trim().toLowerCase(),pw=String(props.getProperty('INITIAL_ADMIN_PASSWORD')||'');if(!email||pw.length<12)throw Error('Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD (12+ characters) in Apps Script Project Settings → Script Properties first.');if(rows_('Users').some(u=>u.email===email))throw Error('Email already exists.');const mid=uid_(),id=uid_(),salt=uid_();add_('Members',{memberId:mid,fullName:'Cooperative Administrator',email,status:'ACTIVE',joinedAt:new Date().toISOString(),approvalStatus:'APPROVED',approvedAt:new Date().toISOString(),approvedBy:'SYSTEM'});add_('Users',{userId:id,memberId:mid,email,passwordHash:hashPassword_(pw,salt),passwordSalt:salt,passwordVersion:'ITERATED-SHA256-10000',status:'ACTIVE'});const role=rows_('Roles').find(r=>r.roleName==='SUPER_ADMIN');add_('UserRoles',{userId:id,roleId:role.roleId,assignedBy:'SYSTEM',assignedAt:new Date().toISOString(),active:true});audit_('SYSTEM','INITIAL_ADMIN_CREATED','User',id,{}, {email});props.deleteProperty('INITIAL_ADMIN_EMAIL');props.deleteProperty('INITIAL_ADMIN_PASSWORD');Logger.log('Administrator created: '+email+'. Temporary setup properties were cleared.');}
/**
 * One-time recovery for the existing Super Administrator.
 * Set ADMIN_PASSWORD_RESET_EMAIL and ADMIN_PASSWORD_RESET in Script Properties,
 * then run this function manually from the Apps Script editor as the project owner.
 * The password is never logged or returned; both temporary properties are cleared on success.
 */
function resetSuperAdminPassword(){
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const props=PropertiesService.getScriptProperties();
    const email=String(props.getProperty('ADMIN_PASSWORD_RESET_EMAIL')||'').trim().toLowerCase();
    const password=String(props.getProperty('ADMIN_PASSWORD_RESET')||'');
    if(!email||!/^\S+@\S+\.\S+$/.test(email))throw Error('Set a valid ADMIN_PASSWORD_RESET_EMAIL in Script Properties.');
    if(password.length<12)throw Error('Set ADMIN_PASSWORD_RESET to a password of at least 12 characters.');
    const matches=rows_('Users').filter(u=>String(u.email||'').trim().toLowerCase()===email&&u.status==='ACTIVE');
    if(matches.length!==1)throw Error('Exactly one active account for that email must exist before resetting.');
    const user=matches[0];
    const isSuperAdmin=rows_('UserRoles').some(ur=>ur.userId===user.userId&&active_(ur.active)&&rows_('Roles').some(role=>role.roleId===ur.roleId&&role.roleName==='SUPER_ADMIN'&&active_(role.active)));
    if(!isSuperAdmin)throw Error('The selected account does not have an active SUPER_ADMIN role. No password was changed.');
    const salt=uid_(),now=new Date().toISOString();
    update_('Users','userId',user.userId,{passwordHash:hashPassword_(password,salt),passwordSalt:salt,passwordVersion:'ITERATED-SHA256-10000'});
     rows_('Sessions').filter(s=>s.userId===user.userId&&!s.revokedAt).forEach(s=>update_('Sessions','sessionId',s.sessionId,{revokedAt:now}));
    audit_('SCRIPT_OWNER','SUPER_ADMIN_PASSWORD_RESET','User',user.userId,{email},{email,resetAt:now});
    props.deleteProperty('ADMIN_PASSWORD_RESET_EMAIL');
    props.deleteProperty('ADMIN_PASSWORD_RESET');
    Logger.log('Super Administrator password reset successfully for '+email+'. Temporary reset properties were cleared.');
    return 'Super Administrator password reset successfully. Temporary reset properties were cleared.';
  } finally {lock.releaseLock();}
}
function login_(d){
  const email=String(d.email||'').trim().toLowerCase(),pw=String(d.password||''),cache=CacheService.getScriptCache(),key='login-fail:'+hash_(email,'login');
  // The named Super Admin receives a higher allowance; all other accounts keep the standard limit.
  const maxAttempts=email==='sheggun4@gmail.com'?20:8;
  const attempts=Number(cache.get(key)||0);if(attempts>=maxAttempts)throw Error('Too many unsuccessful sign-in attempts. Please wait 15 minutes and try again.');
  const u=rows_('Users').find(x=>x.email===email);
  if(!u||!u.passwordSalt||!verifyPassword_(pw,u)){cache.put(key,String(attempts+1),900);throw Error('Invalid email or password.');}
   if(u.passwordVersion!=='ITERATED-SHA256-10000'){const upgradedSalt=uid_();update_('Users','userId',u.userId,{passwordHash:hashPassword_(pw,upgradedSalt),passwordSalt:upgradedSalt,passwordVersion:'ITERATED-SHA256-10000'});}
  if(u.status!=='ACTIVE')throw Error(u.status==='PENDING'?'Your membership is awaiting administrator approval.':'This account is not active.');
  const member=rows_('Members').find(m=>m.memberId===u.memberId);if(!member||member.status!=='ACTIVE'||(member.approvalStatus&&member.approvalStatus!=='APPROVED'))throw Error('Your membership is not active.');
  cache.remove(key);const token=createSession_(u.userId);
  update_('Users','userId',u.userId,{lastLoginAt:new Date().toISOString()});audit_(u.userId,'LOGIN','User',u.userId,{},{});
  return{token,profile:profile_(u),summary:summary_(u)};
}
function logout_(token){if(token){const h=hash_(token,secret_('SESSION_PEPPER'));const s=rows_('Sessions').find(x=>x.tokenHash===h&&!x.revokedAt);if(s)update_('Sessions','sessionId',s.sessionId,{revokedAt:new Date().toISOString()});}return{loggedOut:true};}
function auth_(token){if(!token)throw Error('Session expired. Please sign in again.');const h=hash_(token,secret_('SESSION_PEPPER')),now=Date.now(),s=rows_('Sessions').find(x=>x.tokenHash===h&&!x.revokedAt&&new Date(x.expiresAt).getTime()>now);if(!s)throw Error('Session expired. Please sign in again.');const u=rows_('Users').find(x=>x.userId===s.userId&&x.status==='ACTIVE');if(!u)throw Error('Account unavailable.');return u;}
function profile_(u){const m=rows_('Members').find(x=>x.memberId===u.memberId)||{},roles=rows_('UserRoles').filter(x=>x.userId===u.userId&&active_(x.active)).map(x=>rows_('Roles').find(r=>r.roleId===x.roleId)).filter(Boolean).map(r=>r.roleName);return{name:m.fullName||u.email,email:u.email,roles:roles.length?roles:['MEMBER']};}
function summary_(u){const m=rows_('Members').find(x=>x.memberId===u.memberId)||{},tx=rows_('Transactions').filter(x=>x.memberId===m.memberId&&x.status==='POSTED'),s=tx.filter(x=>x.ledger===LEDGER_NAMES[0]).reduce((a,x)=>a+(x.direction==='IN'?1:-1)*Number(x.amount),0),l=rows_('Loans').filter(x=>x.memberId===m.memberId&&x.status==='ACTIVE').reduce((a,x)=>a+Number(x.outstanding||0),0),p=rows_('Requests').filter(x=>x.memberId===m.memberId&&['PENDING','RECOMMENDED','APPROVED'].includes(x.status)).length,w=tx.filter(x=>x.ledger===LEDGER_NAMES[2]).reduce((a,x)=>a+(x.direction==='OUT'?1:-1)*Number(x.amount||0),0),result={mySavings:s.toLocaleString('en-NG',{style:'currency',currency:'NGN'}),loanBalance:l.toLocaleString('en-NG',{style:'currency',currency:'NGN'}),welfare:w.toLocaleString('en-NG',{style:'currency',currency:'NGN'}),pending:p,recent:[]};if(profile_(u).roles.some(r=>r!=='MEMBER'))result.cooperativeSummary='Total cooperative contributions recorded: '+totalContributions_().toLocaleString('en-NG',{style:'currency',currency:'NGN'});return result;}
function totalContributions_(){const all=rows_('Transactions'),byId={};all.forEach(t=>byId[t.transactionId]=t);return all.filter(t=>t.ledger===LEDGER_NAMES[0]&&t.status==='POSTED'&&t.category!=='Ledger transfer'&&!(t.reversalOf&&byId[t.reversalOf]&&byId[t.reversalOf].category==='Ledger transfer')).reduce((s,t)=>s+(t.direction==='IN'?1:-1)*Number(t.amount||0),0);}
function myTransactions_(token){
  const u=auth_(token),own=rows_('Transactions').filter(t=>t.memberId===u.memberId&&t.status==='POSTED').slice(-30).reverse();
  return own.map(t=>({date:t.createdAt,ledger:t.ledger,direction:t.direction,amount:Number(t.amount),category:t.category,reference:t.reference}));
}


function listContributionTypes_(token){auth_(token);return rows_('ContributionTypes').filter(x=>active_(x.active)).map(x=>({typeId:x.typeId,name:x.name}));}
function adminListContributionTypes_(token){const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);return rows_('ContributionTypes').map(x=>({typeId:x.typeId,name:x.name,active:active_(x.active)}));}
function adminAddContributionType_(token,d){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);
  const name=String(d.name||'').trim();if(name.length<2||name.length>60)throw Error('Category name must contain 2 to 60 characters.');
  if(rows_('ContributionTypes').some(x=>String(x.name).toLowerCase()===name.toLowerCase()))throw Error('That contribution category already exists.');
  const id=uid_();add_('ContributionTypes',{typeId:id,name,active:true,createdBy:u.userId,createdAt:new Date().toISOString()});
  audit_(u.userId,'CONTRIBUTION_TYPE_CREATED','ContributionType',id,{}, {name});return {message:'Contribution category added.'};
}
function adminSetContributionType_(token,d){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);
  const item=rows_('ContributionTypes').find(x=>x.typeId===String(d.typeId||''));if(!item)throw Error('Contribution category not found.');
  const enabled=String(d.active)==='true'||d.active===true;
  update_('ContributionTypes','typeId',item.typeId,{active:enabled});
  audit_(u.userId,'CONTRIBUTION_TYPE_UPDATED','ContributionType',item.typeId,{active:active_(item.active)},{active:enabled});
  return {message:enabled?'Contribution category activated.':'Contribution category deactivated.'};
}

function myLoans_(token){const u=auth_(token);return rows_('Loans').filter(l=>l.memberId===u.memberId).map(l=>({loanId:l.loanId,principal:Number(l.principal||0),outstanding:Number(l.outstanding||0),termMonths:Number(l.termMonths||0),status:l.status}));}
function verifyLoanRepayment_(token,d){return locked_(function(){
  const actor=auth_(token),r=rows_('Requests').find(x=>x.requestId===String(d.requestId||'')&&x.requestType==='LOAN_REPAYMENT'&&x.status==='PENDING');
  if(!r)throw Error('Pending loan repayment request not found.');requireRole_(actor,['SUPER_ADMIN','PAYMENT_VERIFIER']);
  if(r.memberId===actor.memberId)throw Error('You cannot verify your own loan repayment.');
  const loan=rows_('Loans').find(x=>x.loanId===r.loanId&&x.memberId===r.memberId&&x.status==='ACTIVE');if(!loan)throw Error('Active loan linked to this repayment was not found.');
  const amount=Number(r.amount),ref=String(d.bankReference||r.bankReference||'').trim();
  if(!Number.isFinite(amount)||amount<=0||amount>Number(loan.outstanding||0)||!ref)throw Error('Repayment amount or bank reference is invalid.');
  const alert=rows_('BankAlerts').find(a=>String(a.bankReference)===ref&&a.reconciliationStatus==='UNRECONCILED');
  if(!alert||alert.direction!=='IN'||Number(alert.amount)!==amount)throw Error('No unreconciled incoming bank alert matches this repayment reference and amount.');
  if(alert.recordedBy===actor.userId)throw Error('The person who recorded the bank alert cannot verify this repayment.');
  const txid=uid_(),now=new Date().toISOString(),remaining=Number(loan.outstanding)-amount;
  add_('Transactions',{transactionId:txid,memberId:r.memberId,ledger:LEDGER_NAMES[1],direction:'IN',amount,category:'Loan repayment',reference:ref,status:'POSTED',createdAt:now,verifiedBy:actor.userId,approvedBy:actor.userId});
  add_('Repayments',{repaymentId:uid_(),loanId:loan.loanId,amount,transactionId:txid,paymentDate:now});
  update_('Loans','loanId',loan.loanId,{outstanding:remaining,status:remaining<=0?'PAID':'ACTIVE'});update_('Requests','requestId',r.requestId,{status:'POSTED',bankReference:ref,ledgerTransactionId:txid});
  update_('BankAlerts','alertId',alert.alertId,{reconciliationStatus:'RECONCILED'});
  audit_(actor.userId,'LOAN_REPAYMENT_POSTED','Transaction',txid,{}, {requestId:r.requestId,loanId:loan.loanId,amount,remaining,bankReference:ref});
  notifyUser_(r.memberId,'Loan repayment verified','Your loan repayment of ₦'+amount.toLocaleString('en-NG')+' has been verified. Remaining balance: ₦'+remaining.toLocaleString('en-NG')+'.','Transaction',txid);
  return {message:'Bank-matched loan repayment posted. Remaining balance: ₦'+remaining.toLocaleString('en-NG')};
});}

function myRequests_(token){const u=auth_(token);return rows_('Requests').filter(r=>r.memberId===u.memberId).slice(-30).reverse().map(r=>({date:r.createdAt,type:r.requestType,amount:Number(r.amount),status:r.status,purpose:r.purpose,bankReference:r.bankReference||''}));}
function submit_(token,d){
  const u=auth_(token),m=rows_('Members').find(x=>x.memberId===u.memberId);if(!m)throw Error('Member record not found.');
  const key=String(d.id||d.idempotencyKey||uid_()),lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const payloadHash=hash_(JSON.stringify(d),'sync'),old=rows_('SyncInbox').find(x=>x.idempotencyKey===key);
    if(old){if(old.memberId!==m.memberId||old.payloadHash!==payloadHash)throw Error('This offline request identifier was already used for a different request.');return JSON.parse(old.result);}
    if(!['contribution','loan','welfare','repayment'].includes(d.action))throw Error('Invalid request type.');
    const amount=Number(d.amount);if(!Number.isFinite(amount)||amount<=0)throw Error('Enter a valid positive amount.');
    if(d.action==='contribution'){const allTypes=rows_('ContributionTypes'),types=allTypes.filter(x=>active_(x.active));if(allTypes.length&&(!types.length||!types.some(x=>x.name===String(d.category||''))))throw Error('Choose an active contribution category configured by the administrator.');}if(d.action==='loan'&&(!Number.isInteger(Number(d.repaymentMonths))||Number(d.repaymentMonths)<1))throw Error('Enter a valid repayment period in whole months.');
    if(d.action==='repayment'){const loan=rows_('Loans').find(x=>x.loanId===String(d.loanId||'')&&x.memberId===u.memberId&&x.status==='ACTIVE');if(!loan||amount>Number(loan.outstanding||0))throw Error('Select one of your active loans and enter an amount not exceeding its outstanding balance.');}
    const r={requestId:uid_(),memberId:m.memberId,requestType:d.action==='repayment'?'LOAN_REPAYMENT':d.action.toUpperCase(),amount,category:String(d.category||''),loanId:String(d.loanId||''),purpose:String(d.note||d.purpose||''),status:'PENDING',bankReference:String(d.bankReference||''),repaymentMonths:Number(d.repaymentMonths||0),createdAt:new Date().toISOString(),idempotencyKey:key};
    add_('Requests',r);const result={requestId:r.requestId,status:'PENDING',message:'Received for review. Official balances are unchanged.'};
    add_('SyncInbox',{idempotencyKey:key,memberId:m.memberId,payloadHash,result:JSON.stringify(result),receivedAt:new Date().toISOString()});
    audit_(u.userId,'REQUEST_SUBMITTED','Request',r.requestId,{},r);
     const targetRoles=d.action==='loan'?['LOAN_COMMITTEE','SUPER_ADMIN']:d.action==='welfare'?['WELFARE_OFFICER','SUPER_ADMIN']:['PAYMENT_VERIFIER','SUPER_ADMIN'];
     notifyRoles_(targetRoles,'New '+r.requestType.toLowerCase().replace(/_/g,' ')+' request','A member submitted a request for ₦'+amount.toLocaleString('en-NG')+'.','Request',r.requestId);
     return result;
  } finally {lock.releaseLock();}
}

function checkRegistrationThrottle_(email){const cache=CacheService.getScriptCache(),key='registration-attempt:'+hash_(email,'registration'),count=Number(cache.get(key)||0);if(count>=5)throw Error('Too many registration attempts for this email. Please try again later.');cache.put(key,String(count+1),3600);}
function register_(d){
  const name=String(d.fullName||'').trim(),email=String(d.email||'').trim().toLowerCase(),phone=String(d.phone||'').trim(),password=String(d.password||'');
  if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter your full name and a valid email address.');
  checkRegistrationThrottle_(email);
  if(password.length<12)throw Error('Password must contain at least 12 characters.');
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    if(rows_('Users').some(x=>String(x.email).toLowerCase()===email))throw Error('An account with this email already exists.');
    const memberId=uid_(),userId=uid_(),salt=uid_(),now=new Date().toISOString();
    add_('Members',{memberId,fullName:name,email,phone,status:'PENDING',joinedAt:now,approvalStatus:'PENDING'});
    add_('Users',{userId,memberId,email,passwordHash:hashPassword_(password,salt),passwordSalt:salt,passwordVersion:'ITERATED-SHA256-10000',status:'PENDING'});
    const role=rows_('Roles').find(r=>r.roleName==='MEMBER');if(role)add_('UserRoles',{userId,roleId:role.roleId,assignedBy:'SELF_REGISTRATION',assignedAt:now,active:true});
    audit_(userId,'MEMBERSHIP_APPLICATION_SUBMITTED','Member',memberId,{}, {name,email});
     notifyRoles_(['SUPER_ADMIN'],'New membership application','A new member application from '+name+' is awaiting review.','Member',memberId);
    return {status:'PENDING',message:'Registration received. You can sign in after the Super Administrator approves your membership.'};
  } finally {lock.releaseLock();}
}
function googleLogin_(d){
  const token=String(d.credential||''),clientId=String(PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID')||'');
  if(!clientId)throw Error('Google sign-in is not configured. The administrator must add GOOGLE_CLIENT_ID in Apps Script Script Properties.');
  if(!token)throw Error('Google credential is missing.');
  const response=UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(token),{muteHttpExceptions:true});
  if(response.getResponseCode()!==200)throw Error('Google sign-in could not be verified.');
  const claims=JSON.parse(response.getContentText());
  if(claims.aud!==clientId||!['accounts.google.com','https://accounts.google.com'].includes(claims.iss)||Number(claims.exp)*1000<=Date.now()||claims.email_verified!=='true'||!claims.sub||!claims.email)throw Error('Google account verification failed.');
  const email=String(claims.email).toLowerCase(),sub=String(claims.sub);checkRegistrationThrottle_(email);const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    let u=rows_('Users').find(x=>x.googleSub===sub);
    if(!u){
      const sameEmail=rows_('Users').find(x=>String(x.email).toLowerCase()===email);
      if(sameEmail)throw Error('This email already has an account. Sign in using its existing method or ask the administrator to link Google sign-in.');
      const memberId=uid_(),userId=uid_(),now=new Date().toISOString();
      add_('Members',{memberId,fullName:String(claims.name||email.split('@')[0]),email,phone:'',status:'PENDING',joinedAt:now,approvalStatus:'PENDING'});
      add_('Users',{userId,memberId,email,passwordHash:'',passwordSalt:'',status:'PENDING',googleSub:sub});
      const role=rows_('Roles').find(r=>r.roleName==='MEMBER');if(role)add_('UserRoles',{userId,roleId:role.roleId,assignedBy:'GOOGLE_SELF_REGISTRATION',assignedAt:now,active:true});
      audit_(userId,'GOOGLE_MEMBERSHIP_APPLICATION_SUBMITTED','Member',memberId,{}, {email});
       notifyRoles_(['SUPER_ADMIN'],'New Google membership application','A Google sign-in membership application from '+String(claims.name||email)+' is awaiting review.','Member',memberId);
      return {status:'PENDING',message:'Google account verified. Your membership is awaiting Super Administrator approval.'};
    }
    const member=rows_('Members').find(m=>m.memberId===u.memberId);
    if(member&&member.approvalStatus==='REJECTED'||u.status==='REJECTED')return {status:'REJECTED',message:'Your membership application was not approved. Please contact the cooperative administrator.'};if(!member||member.status!=='ACTIVE'||u.status!=='ACTIVE'||(member.approvalStatus&&member.approvalStatus!=='APPROVED'))return {status:'PENDING',message:'Your membership is awaiting administrator approval.'};
    const sessionToken=createSession_(u.userId);
    update_('Users','userId',u.userId,{lastLoginAt:new Date().toISOString()});audit_(u.userId,'GOOGLE_LOGIN','User',u.userId,{},{});
    return {status:'ACTIVE',token:sessionToken,profile:profile_(u),summary:summary_(u)};
  } finally {lock.releaseLock();}
}
function adminReviewMembershipUnlocked_(token,d){
  const actor=auth_(token);requireRole_(actor,['SUPER_ADMIN']);
  const member=rows_('Members').find(m=>m.memberId===String(d.memberId||''));if(!member)throw Error('Membership application not found.');
  if((member.approvalStatus||'APPROVED')!=='PENDING')throw Error('This application has already been reviewed.');if(member.memberId===actor.memberId)throw Error('You cannot approve or reject your own membership application.');
  const decision=String(d.decision||'').toUpperCase();if(!['APPROVE','REJECT'].includes(decision))throw Error('Choose APPROVE or REJECT.');
  const user=rows_('Users').find(u=>u.memberId===member.memberId);if(!user)throw Error('Login account not found.');
  const now=new Date().toISOString();
  if(decision==='APPROVE'){
    update_('Members','memberId',member.memberId,{status:'ACTIVE',approvalStatus:'APPROVED',approvedAt:now,approvedBy:actor.userId,rejectionReason:''});
    update_('Users','userId',user.userId,{status:'ACTIVE'});
  }else{
    const reason=String(d.reason||'').trim();if(reason.length<3)throw Error('Enter a brief reason for rejecting this application.');
    update_('Members','memberId',member.memberId,{status:'REJECTED',approvalStatus:'REJECTED',approvedAt:now,approvedBy:actor.userId,rejectionReason:reason});
    update_('Users','userId',user.userId,{status:'REJECTED'});
  }
  audit_(actor.userId,'MEMBERSHIP_'+decision,'Member',member.memberId,{approvalStatus:'PENDING'},{approvalStatus:decision==='APPROVE'?'APPROVED':'REJECTED'});
   notifyUser_(member.memberId,decision==='APPROVE'?'Membership approved':'Membership application update',decision==='APPROVE'?'Your cooperative membership has been approved. You can now sign in.':'Your membership application was not approved. Please contact the cooperative administrator.','Member',member.memberId);
  return {message:decision==='APPROVE'?'Membership approved. The member can now sign in.':'Membership application rejected.'};
}

function adminReviewMembership_(token,d){return locked_(function(){return adminReviewMembershipUnlocked_(token,d);});}
function adminAssignRole_(token,d){return locked_(function(){return adminAssignRoleUnlocked_(token,d);});}
function adminRevokeRole_(token,d){return locked_(function(){return adminRevokeRoleUnlocked_(token,d);});}
function hasRole_(u,names){const p=profile_(u);return p.roles.some(r=>names.includes(r));}
function requireRole_(u,names){if(!hasRole_(u,names))throw Error('You are not authorised to perform this action.');}
function adminListMembers_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);
  return rows_('Members').map(m=>({memberId:m.memberId,name:m.fullName,email:m.email,phone:m.phone||'',status:m.status,approvalStatus:m.approvalStatus||'APPROVED',joinedAt:m.joinedAt,roles:rolesForMember_(m.memberId)}));
}
function rolesForMember_(memberId){
  const user=rows_('Users').find(x=>x.memberId===memberId);if(!user)return ['MEMBER'];
  return rows_('UserRoles').filter(x=>x.userId===user.userId&&active_(x.active)).map(x=>rows_('Roles').find(r=>r.roleId===x.roleId)).filter(Boolean).map(r=>r.roleName);
}
function adminCreateMember_(token,d){
  const actor=auth_(token);requireRole_(actor,['SUPER_ADMIN']);
  const name=String(d.fullName||'').trim(),email=String(d.email||'').trim().toLowerCase(),password=String(d.temporaryPassword||'');
  if(name.length<2||!/^\S+@\S+\.\S+$/.test(email))throw Error('Enter a member name and valid email address.');
  if(password.length<12)throw Error('Temporary password must be at least 12 characters.');
  if(rows_('Users').some(x=>String(x.email).toLowerCase()===email))throw Error('An account with this email already exists.');
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    if(rows_('Users').some(x=>String(x.email).toLowerCase()===email))throw Error('An account with this email already exists.');
    const memberId=uid_(),userId=uid_(),salt=uid_();
    add_('Members',{memberId,staffNo:'',fullName:name,email,phone:String(d.phone||''),status:'ACTIVE',joinedAt:new Date().toISOString(),approvalStatus:'APPROVED',approvedAt:new Date().toISOString(),approvedBy:actor.userId});
    add_('Users',{userId,memberId,email,passwordHash:hashPassword_(password,salt),passwordSalt:salt,passwordVersion:'ITERATED-SHA256-10000',status:'ACTIVE'});
    const role=rows_('Roles').find(r=>r.roleName==='MEMBER');
    if(role)add_('UserRoles',{userId,roleId:role.roleId,assignedBy:actor.userId,assignedAt:new Date().toISOString(),active:true});
    audit_(actor.userId,'MEMBER_CREATED','Member',memberId,{}, {name,email});
    return {memberId,userId,message:'Member account created. Share the temporary password securely.'};
  } finally {lock.releaseLock();}
}
function adminAssignRoleUnlocked_(token,d){
  const actor=auth_(token);requireRole_(actor,['SUPER_ADMIN']);
  const member=rows_('Members').find(m=>m.memberId===String(d.memberId||''));
  const role=rows_('Roles').find(r=>r.roleName===String(d.roleName||'').toUpperCase()&&active_(r.active));
  if(!member||!role)throw Error('Member or role was not found.');if(member.status!=='ACTIVE')throw Error('Approve the membership before assigning official roles.');
  const user=rows_('Users').find(x=>x.memberId===member.memberId);if(!user)throw Error('Member login account not found.');
  const current=rows_('UserRoles').find(x=>x.userId===user.userId&&x.roleId===role.roleId&&active_(x.active));
  if(current)return {message:'This role is already assigned.'};
  add_('UserRoles',{userId:user.userId,roleId:role.roleId,assignedBy:actor.userId,assignedAt:new Date().toISOString(),active:true});
  audit_(actor.userId,'ROLE_ASSIGNED','User',user.userId,{}, {role:role.roleName,memberId:member.memberId});
  return {message:role.roleName+' assigned to '+member.fullName+'.'};
}
function adminRevokeRoleUnlocked_(token,d){
  const actor=auth_(token);requireRole_(actor,['SUPER_ADMIN']);
  const member=rows_('Members').find(m=>m.memberId===String(d.memberId||''));
  const role=rows_('Roles').find(r=>r.roleName===String(d.roleName||'').toUpperCase());
  if(!member||!role)throw Error('Member or role was not found.');
  const user=rows_('Users').find(x=>x.memberId===member.memberId);if(!user)throw Error('Member login account not found.');
  const assignment=rows_('UserRoles').find(x=>x.userId===user.userId&&x.roleId===role.roleId&&active_(x.active));
  if(!assignment)throw Error('That role is not currently assigned.');
  if(role.roleName==='SUPER_ADMIN'&&rows_('UserRoles').filter(x=>x.roleId===role.roleId&&active_(x.active)).length<=1)throw Error('At least one Super Administrator must remain active.');
  const sh=SpreadsheetApp.openById(activeDatabaseId_()).getSheetByName('UserRoles');
  const data=sh.getDataRange().getValues(),headers=data[0],roleCol=headers.indexOf('roleId'),activeCol=headers.indexOf('active'),userCol=headers.indexOf('userId');
  for(let i=1;i<data.length;i++)if(String(data[i][userCol])===String(user.userId)&&String(data[i][roleCol])===String(role.roleId)&&active_(data[i][activeCol]))sh.getRange(i+1,activeCol+1).setValue(false);
  audit_(actor.userId,'ROLE_REVOKED','User',user.userId,{}, {role:role.roleName,memberId:member.memberId});
  return {message:role.roleName+' revoked from '+member.fullName+'.'};
}
function leaderListRequests_(token){
  const u=auth_(token),roles=profile_(u).roles;
  requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER','SECRETARY','LOAN_COMMITTEE','WELFARE_OFFICER','PAYMENT_VERIFIER','AUDITOR']);
  let list=rows_('Requests').filter(r=>['PENDING','RECOMMENDED','APPROVED'].includes(r.status));
  if(!roles.some(r=>['SUPER_ADMIN','CHAIRMAN','TREASURER','SECRETARY','AUDITOR'].includes(r))){
    const allowed=[];if(roles.includes('LOAN_COMMITTEE'))allowed.push('LOAN');if(roles.includes('WELFARE_OFFICER'))allowed.push('WELFARE');if(roles.includes('PAYMENT_VERIFIER'))allowed.push('CONTRIBUTION','LOAN_REPAYMENT');
    list=list.filter(r=>allowed.includes(r.requestType));
  }
  return list.map(r=>({requestId:r.requestId,type:r.requestType,amount:Number(r.amount),approvedAmount:Number(r.approvedAmount||0),status:r.status,bankReference:r.bankReference||'',purpose:r.purpose,createdAt:r.createdAt,memberName:r.requestType==='EXPENSE'?'Cooperative expense':(rows_('Members').find(m=>m.memberId===r.memberId)||{}).fullName||'Member'}));
}


function submitExpense_(token,d){return locked_(function(){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','TREASURER']);
  const amount=Number(d.amount),category=String(d.category||'').trim(),purpose=String(d.purpose||'').trim();
  if(!Number.isFinite(amount)||amount<=0||category.length<2||purpose.length<3)throw Error('Enter a valid amount, expense category and purpose.');
  const id=uid_(),now=new Date().toISOString();
  add_('Requests',{requestId:id,memberId:'',requestType:'EXPENSE',amount,category,purpose,status:'PENDING',createdAt:now,requestedBy:u.userId});
  audit_(u.userId,'EXPENSE_REQUESTED','Request',id,{}, {amount,category,purpose});
  return {requestId:id,message:'Expense submitted for independent approval.'};
});}
function approveExpense_(token,d){return locked_(function(){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN']);
  const r=rows_('Requests').find(x=>x.requestId===String(d.requestId||'')&&x.requestType==='EXPENSE'&&x.status==='PENDING');
  if(!r)throw Error('Pending expense request not found.');
  if(r.requestedBy===u.userId)throw Error('The expense requester cannot approve their own expense.');
  update_('Requests','requestId',r.requestId,{status:'APPROVED',approvedBy:u.userId,approvedAmount:Number(r.amount)});
  add_('Approvals',{approvalId:uid_(),requestId:r.requestId,stage:'EXPENSE_APPROVAL',decision:'APPROVE',actorId:u.userId,note:String(d.note||''),createdAt:new Date().toISOString()});
  audit_(u.userId,'EXPENSE_APPROVED','Request',r.requestId,{status:'PENDING'},{status:'APPROVED',amount:Number(r.amount)});
  notifyUserId_(r.requestedBy,'Expense approved','Your expense request for ₦'+Number(r.amount).toLocaleString('en-NG')+' has been approved and is awaiting bank-matched payment.','Request',r.requestId);
  return {message:'Expense approved. It has not yet been paid or posted.'};
});}

function reviewRequestUnlocked_(token,d){
  const actor=auth_(token),r=rows_('Requests').find(x=>x.requestId===String(d.requestId||''));if(!r)throw Error('Request not found.');
  if(r.status!=='PENDING')throw Error('This request is no longer awaiting committee review.');
  const required=r.requestType==='LOAN'?'LOAN_COMMITTEE':r.requestType==='WELFARE'?'WELFARE_OFFICER':'';
  if(!required)throw Error('This request type does not use committee recommendation.');
  requireRole_(actor,['SUPER_ADMIN',required]);
  if(r.memberId===actor.memberId)throw Error('You cannot review your own request.');
  const decision=String(d.decision||'').toUpperCase();if(!['RECOMMEND','DECLINE'].includes(decision))throw Error('Choose RECOMMEND or DECLINE.');
  const note=String(d.note||'').trim();if(note.length<3)throw Error('Add a short review note.');
  update_('Requests','requestId',r.requestId,{status:decision==='RECOMMEND'?'RECOMMENDED':'DECLINED',reviewedBy:actor.userId,reviewNote:note});
  add_('Approvals',{approvalId:uid_(),requestId:r.requestId,stage:'COMMITTEE_REVIEW',decision,actorId:actor.userId,note,createdAt:new Date().toISOString()});
  audit_(actor.userId,'REQUEST_'+decision,'Request',r.requestId,{status:r.status},{status:decision==='RECOMMEND'?'RECOMMENDED':'DECLINED'});
   notifyUser_(r.memberId,decision==='RECOMMEND'?'Request recommended':'Request declined',decision==='RECOMMEND'?'Your request has been recommended and is awaiting final approval.':'Your request was declined at committee review.','Request',r.requestId);
  return {message:decision==='RECOMMEND'?'Recommendation recorded for final approval.':'Request declined at committee review.'};
}
function approveRequestUnlocked_(token,d){
  const actor=auth_(token),r=rows_('Requests').find(x=>x.requestId===String(d.requestId||''));if(!r||r.status!=='RECOMMENDED')throw Error('Only recommended requests can receive final approval.');
  requireRole_(actor,['SUPER_ADMIN','CHAIRMAN']);
  if(r.memberId===actor.memberId||r.reviewedBy===actor.userId)throw Error('Final approval must be independent of the applicant and committee reviewer.');
  const amount=Number(d.approvedAmount);if(!Number.isFinite(amount)||amount<=0||amount>Number(r.amount))throw Error('Approved amount must be positive and cannot exceed the requested amount.');
  update_('Requests','requestId',r.requestId,{status:'APPROVED',approvedBy:actor.userId,approvedAmount:amount});
  add_('Approvals',{approvalId:uid_(),requestId:r.requestId,stage:'FINAL_APPROVAL',decision:'APPROVE',actorId:actor.userId,note:String(d.note||''),createdAt:new Date().toISOString()});
  audit_(actor.userId,'REQUEST_APPROVED','Request',r.requestId,{status:r.status},{status:'APPROVED',approvedAmount:amount});
   notifyUser_(r.memberId,'Request approved','Your request has received final approval. Disbursement is still subject to bank verification.','Request',r.requestId);
  return {message:'Final approval recorded. No money has been disbursed yet.'};
}
function verifyContributionUnlocked_(token,d){
  const actor=auth_(token),r=rows_('Requests').find(x=>x.requestId===String(d.requestId||''));if(!r||r.requestType!=='CONTRIBUTION'||r.status!=='PENDING')throw Error('Contribution request is not awaiting verification.');
  requireRole_(actor,['SUPER_ADMIN','PAYMENT_VERIFIER']);
  if(r.memberId===actor.memberId)throw Error('You cannot verify your own contribution.');
  const ref=String(d.bankReference||r.bankReference||'').trim();if(!ref)throw Error('A bank reference is required.');
  const alert=rows_('BankAlerts').find(a=>String(a.bankReference)===ref&&a.reconciliationStatus==='UNRECONCILED');
  if(!alert||alert.direction!=='IN'||Number(alert.amount)!==Number(r.amount))throw Error('No unreconciled incoming bank alert matches this reference and amount.');
  if(alert.recordedBy===actor.userId)throw Error('The person who recorded the bank alert cannot verify the same transaction.');
  const txid=uid_(),now=new Date().toISOString();
  add_('Transactions',{transactionId:txid,memberId:r.memberId,ledger:LEDGER_NAMES[0],direction:'IN',amount:Number(r.amount),category:r.category||'Contribution',reference:ref,status:'POSTED',createdAt:now,verifiedBy:actor.userId,approvedBy:actor.userId});
  update_('BankAlerts','alertId',alert.alertId,{reconciliationStatus:'RECONCILED'});
  update_('Requests','requestId',r.requestId,{status:'POSTED',bankReference:ref,ledgerTransactionId:txid});
  audit_(actor.userId,'CONTRIBUTION_VERIFIED_AND_POSTED','Transaction',txid,{}, {requestId:r.requestId,amount:Number(r.amount),bankReference:ref});
   notifyUser_(r.memberId,'Contribution verified','Your contribution of ₦'+Number(r.amount).toLocaleString('en-NG')+' has been verified and added to your account.','Transaction',txid);
  return {message:'Bank-matched contribution verified and posted to the member savings ledger.'};
}
function disburseRequestUnlocked_(token,d){
  const actor=auth_(token),r=rows_('Requests').find(x=>x.requestId===String(d.requestId||''));if(!r||r.status!=='APPROVED')throw Error('Only finally approved requests can be disbursed.');
  requireRole_(actor,['SUPER_ADMIN','TREASURER']);
  if((r.memberId&&r.memberId===actor.memberId)||r.requestedBy===actor.userId||r.reviewedBy===actor.userId||r.approvedBy===actor.userId)throw Error('Disbursement must be independent of the requester, reviewer and final approver.');
  const ref=String(d.bankReference||'').trim();if(!ref)throw Error('Enter the bank reference for the outgoing payment.');
  const alert=rows_('BankAlerts').find(a=>String(a.bankReference)===ref&&a.reconciliationStatus==='UNRECONCILED');
  const amount=Number(r.approvedAmount||0);if(!alert||alert.direction!=='OUT'||Number(alert.amount)!==amount)throw Error('No unreconciled outgoing bank alert matches the approved amount and reference.');
  if(alert.recordedBy===actor.userId)throw Error('The person who recorded the bank alert cannot verify the same disbursement.');
  const ledger=r.requestType==='LOAN'?LEDGER_NAMES[1]:r.requestType==='WELFARE'?LEDGER_NAMES[2]:r.requestType==='EXPENSE'?LEDGER_NAMES[3]:'';
  if(!ledger)throw Error('Only approved loan and welfare requests can be disbursed here.');if(ledgerBalance_(ledger)<amount)throw Error('The selected fund does not have enough available balance for this disbursement.');
  const txid=uid_(),now=new Date().toISOString();
  add_('Transactions',{transactionId:txid,memberId:r.memberId,ledger,direction:'OUT',amount,category:r.requestType,reference:ref,status:'POSTED',createdAt:now,verifiedBy:actor.userId,approvedBy:r.approvedBy});
  update_('BankAlerts','alertId',alert.alertId,{reconciliationStatus:'RECONCILED'});
  update_('Requests','requestId',r.requestId,{status:'DISBURSED',disbursedBy:actor.userId,ledgerTransactionId:txid});
  if(r.requestType==='LOAN')add_('Loans',{loanId:uid_(),memberId:r.memberId,principal:amount,interestRate:'',termMonths:Number(r.repaymentMonths||0),approvedAmount:amount,outstanding:amount,status:'ACTIVE',disbursementTransactionId:txid});
  audit_(actor.userId,'REQUEST_DISBURSED','Transaction',txid,{}, {requestId:r.requestId,ledger,amount,bankReference:ref});
   if(r.memberId)notifyUser_(r.memberId,r.requestType==='LOAN'?'Loan disbursed':'Welfare support disbursed','A payment of ₦'+amount.toLocaleString('en-NG')+' has been recorded.','Transaction',txid);
  return {message:'Bank-matched disbursement posted to the '+ledger+' ledger.'};
}


function locked_(fn){const lock=LockService.getScriptLock();lock.waitLock(20000);try{return fn();}finally{lock.releaseLock();}}
function reviewRequest_(token,d){return locked_(function(){return reviewRequestUnlocked_(token,d);});}
function approveRequest_(token,d){return locked_(function(){return approveRequestUnlocked_(token,d);});}
function verifyContribution_(token,d){return locked_(function(){return verifyContributionUnlocked_(token,d);});}
function disburseRequest_(token,d){return locked_(function(){return disburseRequestUnlocked_(token,d);});}

function recordBankAlert_(token,d){return locked_(function(){return recordBankAlertUnlocked_(token,d);});}
function recordBankAlertUnlocked_(token,d){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','BANK_ALERT_OFFICER']);
  const direction=String(d.direction||'').toUpperCase(),amount=Number(d.amount),ref=String(d.bankReference||'').trim();
  if(!['IN','OUT'].includes(direction)||!Number.isFinite(amount)||amount<=0||!ref)throw Error('Enter direction, a valid amount and the bank reference.');
  if(rows_('BankAlerts').some(a=>String(a.bankReference)===ref))throw Error('This bank reference has already been recorded.');
  const id=uid_(),record={alertId:id,direction,amount,bankReference:ref,narration:String(d.narration||''),transactionDate:String(d.transactionDate||new Date().toISOString()),recordedBy:u.userId,evidenceFileId:'',reconciliationStatus:'UNRECONCILED'};
  add_('BankAlerts',record);audit_(u.userId,'BANK_ALERT_RECORDED','BankAlert',id,{},record);
   notifyRoles_(['SUPER_ADMIN','CHAIRMAN','TREASURER','PAYMENT_VERIFIER'],'New bank transaction alert',direction+' bank alert recorded for ₦'+amount.toLocaleString('en-NG')+'. It remains unreconciled.','BankAlert',id);
  return {alertId:id,status:'UNRECONCILED',message:'Bank alert recorded for leadership review. It has not credited or debited any ledger.'};
}
function leaderListBankAlerts_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER','SECRETARY','LOAN_COMMITTEE','WELFARE_OFFICER','PAYMENT_VERIFIER','BANK_ALERT_OFFICER','AUDITOR']);
  return rows_('BankAlerts').slice(-100).reverse().map(a=>({direction:a.direction,amount:Number(a.amount),bankReference:a.bankReference,narration:a.narration,transactionDate:a.transactionDate,reconciliationStatus:a.reconciliationStatus}));
}

function setLedgerOpeningBalance_(token,d){return locked_(function(){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);
  const name=String(d.ledgerName||''),ledger=rows_('Ledgers').find(x=>x.ledgerName===name),amount=Number(d.amount);
  if(!ledger)throw Error('Ledger not found.');
  if(!Number.isFinite(amount)||amount<0)throw Error('Opening balance must be zero or a positive amount.');
  if(rows_('Transactions').some(t=>t.ledger===name&&t.status==='POSTED'))throw Error('Opening balance is locked after the first posted transaction. Use an approved adjustment/reversal workflow.');
  const before=Number(ledger.openingBalance||0);
  update_('Ledgers','ledgerId',ledger.ledgerId,{openingBalance:amount});
  audit_(u.userId,'LEDGER_OPENING_BALANCE_SET','Ledger',ledger.ledgerId,{openingBalance:before},{openingBalance:amount});
  return {message:'Opening balance saved for '+name+'.'};
});}

function ledgerBalance_(name){const l=rows_('Ledgers').find(x=>x.ledgerName===name);if(!l)throw Error('Ledger not configured: '+name);return Number(l.openingBalance||0)+rows_('Transactions').filter(t=>t.ledger===name&&t.status==='POSTED').reduce((s,t)=>s+(t.direction==='IN'?1:-1)*Number(t.amount||0),0);}
function ledgerSummary_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER','AUDITOR']);
  return rows_('Ledgers').map(l=>{const posted=rows_('Transactions').filter(t=>t.ledger===l.ledgerName&&t.status==='POSTED');const balance=Number(l.openingBalance||0)+posted.reduce((s,t)=>s+(t.direction==='IN'?1:-1)*Number(t.amount||0),0);return{name:l.ledgerName,balance};});
}




function listReversibleTransactions_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','TREASURER','AUDITOR']);
  const pending=rows_('ReversalRequests').filter(x=>x.status==='PENDING').map(x=>x.transactionId);return rows_('Transactions').filter(t=>t.status==='POSTED'&&!t.reversalTransactionId&&!t.reversalOf&&!pending.includes(t.transactionId)).slice(-100).reverse().map(t=>({transactionId:t.transactionId,ledger:t.ledger,direction:t.direction,amount:Number(t.amount),category:t.category,reference:t.reference,createdAt:t.createdAt}));
}
function requestTransactionReversal_(token,d){return locked_(function(){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','TREASURER']);
  const t=rows_('Transactions').find(x=>x.transactionId===String(d.transactionId||'')&&x.status==='POSTED'&&!x.reversalTransactionId&&!x.reversalOf);
  if(!t)throw Error('Posted transaction not found or already reversed.');const pending=rows_('ReversalRequests').filter(x=>x.status==='PENDING');if(pending.some(x=>{const p=rows_('Transactions').find(z=>z.transactionId===x.transactionId);return p&&(p.transactionId===t.transactionId||(p.category==='Ledger transfer'&&t.category==='Ledger transfer'&&p.reference===t.reference));}))throw Error('A reversal request is already pending for this transaction.');
  const reason=String(d.reason||'').trim();if(reason.length<5)throw Error('Provide a clear reason for the reversal.');
  if(t.category==='Ledger transfer'&& !t.reference)throw Error('Transfer record is incomplete and cannot be reversed safely.');
  const id=uid_(),now=new Date().toISOString();
  add_('ReversalRequests',{reversalRequestId:id,transactionId:t.transactionId,reason,status:'PENDING',requestedBy:u.userId,createdAt:now});
  audit_(u.userId,'TRANSACTION_REVERSAL_REQUESTED','ReversalRequest',id,{}, {transactionId:t.transactionId,reason});
  return {message:'Reversal request submitted for independent approval.'};
});}
function listReversalRequests_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER','AUDITOR']);
  return rows_('ReversalRequests').filter(x=>x.status==='PENDING').slice(-100).reverse().map(x=>({reversalRequestId:x.reversalRequestId,transactionId:x.transactionId,reason:x.reason,requestedBy:x.requestedBy}));
}
function approveTransactionReversal_(token,d){return locked_(function(){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN']);
  const q=rows_('ReversalRequests').find(x=>x.reversalRequestId===String(d.reversalRequestId||'')&&x.status==='PENDING');if(!q)throw Error('Pending reversal request not found.');
  if(q.requestedBy===u.userId)throw Error('The reversal requester cannot approve the reversal.');
  const original=rows_('Transactions').find(x=>x.transactionId===q.transactionId&&x.status==='POSTED'&&!x.reversalTransactionId&&!x.reversalOf);if(!original)throw Error('Original transaction is no longer eligible for reversal.');
  let originals=[original];
  if(original.category==='Ledger transfer'){originals=rows_('Transactions').filter(x=>x.reference===original.reference&&x.category==='Ledger transfer'&&x.status==='POSTED'&&!x.reversalTransactionId&&!x.reversalOf);if(originals.length!==2||originals.filter(x=>x.direction==='IN').length!==1||originals.filter(x=>x.direction==='OUT').length!==1||Number(originals[0].amount)!==Number(originals[1].amount))throw Error('The paired transfer entries are incomplete or inconsistent; manual audit is required before reversal.');}
  const entriesToReverse=originals.length?originals:[original];entriesToReverse.forEach(t=>{if(t.direction==='IN'&&ledgerBalance_(t.ledger)<Number(t.amount))throw Error('Insufficient current balance in '+t.ledger+' to reverse this incoming transaction safely. Resolve the fund position before reversal.');});
  if(original.category==='LOAN'&&original.direction==='OUT'){
    const loan=rows_('Loans').find(x=>x.disbursementTransactionId===original.transactionId&&x.status==='ACTIVE');
    if(!loan||Number(loan.outstanding)!==Number(original.amount))throw Error('This loan has repayments or later balance changes. Reverse those first before reversing its disbursement.');
    update_('Loans','loanId',loan.loanId,{status:'REVERSED',outstanding:0});
  }
  if(original.category==='Loan repayment'){
    const repayment=rows_('Repayments').find(x=>x.transactionId===original.transactionId&&!x.reversalTransactionId);
    if(!repayment)throw Error('Loan repayment link is missing or already reversed.');
    const loan=rows_('Loans').find(x=>x.loanId===repayment.loanId);if(!loan)throw Error('Linked loan record not found.');
    update_('Loans','loanId',loan.loanId,{outstanding:Number(loan.outstanding||0)+Number(repayment.amount),status:'ACTIVE'});
  }
  const now=new Date().toISOString(),ids=[];
  originals.forEach(t=>{
    const id=uid_();ids.push(id);
    add_('Transactions',{transactionId:id,memberId:t.memberId,ledger:t.ledger,direction:t.direction==='IN'?'OUT':'IN',amount:Number(t.amount),category:'Reversal',reference:'REVERSAL-'+t.transactionId,status:'POSTED',createdAt:now,verifiedBy:u.userId,approvedBy:u.userId,reversalOf:t.transactionId});
    update_('Transactions','transactionId',t.transactionId,{reversalTransactionId:id});
    if(t.category==='Loan repayment'){const rp=rows_('Repayments').find(x=>x.transactionId===t.transactionId);if(rp)update_('Repayments','repaymentId',rp.repaymentId,{reversalTransactionId:id});}
    const req=rows_('Requests').find(x=>x.ledgerTransactionId===t.transactionId);if(req)update_('Requests','requestId',req.requestId,{status:'REVERSED'});
  });
  if(original.category==='Ledger transfer'){const transfer=rows_('Transfers').find(x=>x.transferId&&original.reference==='TRANSFER-'+x.transferId);if(transfer)update_('Transfers','transferId',transfer.transferId,{status:'REVERSED'});}
  update_('ReversalRequests','reversalRequestId',q.reversalRequestId,{status:'POSTED',approvedBy:u.userId,postedAt:now,reversalTransactionId:ids[0]});
  audit_(u.userId,'TRANSACTION_REVERSAL_POSTED','ReversalRequest',q.reversalRequestId,{transactionId:original.transactionId},{reversalTransactionIds:ids});
  return {message:'Reversal posted. Original ledger entries remain in the audit history.'};
});}

function requestLedgerTransfer_(token,d){return locked_(function(){return requestLedgerTransferUnlocked_(token,d);});}
function requestLedgerTransferUnlocked_(token,d){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','TREASURER']);
  const from=String(d.fromLedger||''),to=String(d.toLedger||''),amount=Number(d.amount),names=rows_('Ledgers').map(x=>x.ledgerName);
  if(!names.includes(from)||!names.includes(to)||from===to)throw Error('Choose two different configured ledgers.');
  if(!Number.isFinite(amount)||amount<=0)throw Error('Enter a valid transfer amount.');
  if(from===to)throw Error('Source and destination ledgers must be different.');
  const id=uid_(),now=new Date().toISOString();
  add_('Transfers',{transferId:id,fromLedger:from,toLedger:to,amount,purpose:String(d.purpose||''),status:'PENDING',requestedBy:u.userId,createdAt:now});
  audit_(u.userId,'LEDGER_TRANSFER_REQUESTED','Transfer',id,{}, {from,to,amount});
  return {message:'Transfer submitted for independent approval.'};
}
function listLedgerTransfers_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER','AUDITOR']);
  return rows_('Transfers').filter(t=>t.status==='PENDING').slice(-100).reverse().map(t=>({transferId:t.transferId,fromLedger:t.fromLedger,toLedger:t.toLedger,amount:Number(t.amount),purpose:t.purpose,requestedBy:t.requestedBy}));
}
function approveLedgerTransfer_(token,d){return locked_(function(){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER']);
  const t=rows_('Transfers').find(x=>x.transferId===String(d.transferId||'')&&x.status==='PENDING');if(!t)throw Error('Pending ledger transfer not found.');
  if(t.requestedBy===u.userId)throw Error('The person who requested a transfer cannot approve it.');
  const amount=Number(t.amount);if(ledgerBalance_(t.fromLedger)<amount)throw Error('The source ledger has insufficient available balance.');
  const now=new Date().toISOString(),outId=uid_(),inId=uid_(),ref='TRANSFER-'+t.transferId;
  add_('Transactions',{transactionId:outId,memberId:'',ledger:t.fromLedger,direction:'OUT',amount,category:'Ledger transfer',reference:ref,status:'POSTED',createdAt:now,verifiedBy:u.userId,approvedBy:u.userId});
  add_('Transactions',{transactionId:inId,memberId:'',ledger:t.toLedger,direction:'IN',amount,category:'Ledger transfer',reference:ref,status:'POSTED',createdAt:now,verifiedBy:u.userId,approvedBy:u.userId});
  update_('Transfers','transferId',t.transferId,{status:'POSTED',approvedBy:u.userId,postedAt:now,outTransactionId:outId,inTransactionId:inId});
  audit_(u.userId,'LEDGER_TRANSFER_POSTED','Transfer',t.transferId,{status:'PENDING'},{status:'POSTED',from:t.fromLedger,to:t.toLedger,amount});
  notifyUserId_(t.requestedBy,'Ledger transfer completed','Your requested transfer of ₦'+amount.toLocaleString('en-NG')+' has been approved and posted.','Transfer',t.transferId);
  return {message:'Approved transfer posted as paired ledger entries.'};
});}

function backupDatabase_(){
  const id=activeDatabaseId_();
  const stamp=Utilities.formatDate(new Date(),Session.getScriptTimeZone(),'yyyy-MM-dd_HH-mm');
  const org=registryRows_('Organizations').find(o=>o.databaseId===id&&o.status==='ACTIVE');
  const copy=org&&org.driveFolderId?DriveApp.getFileById(id).makeCopy((org.name||'Cooperative')+' Backup '+stamp,DriveApp.getFolderById(org.driveFolderId)):DriveApp.getFileById(id).makeCopy('Staff Cooperative Backup '+stamp);
  audit_('SYSTEM','DATABASE_BACKUP_CREATED','DriveFile',copy.getId(),{}, {name:copy.getName(),organizationId:org?org.organizationId:''});
  return {fileId:copy.getId(),name:copy.getName()};
}
function createBackup_(token){const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);const r=backupDatabase_();return {message:'Database backup created in Google Drive: '+r.name};}
function configureBackup_(token,d){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);
  if(activeDatabaseId_()!==PropertiesService.getScriptProperties().getProperty('COOP_DB_ID'))throw Error('Automatic backup scheduling for additional organisations is not enabled yet. Use Back up database for a manual backup.');
  const frequency=String(d.frequency||'').toUpperCase();if(!['DAILY','WEEKLY'].includes(frequency))throw Error('Choose DAILY or WEEKLY backup frequency.');
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='scheduledBackup_').forEach(t=>ScriptApp.deleteTrigger(t));
  const builder=ScriptApp.newTrigger('scheduledBackup_').timeBased();if(frequency==='DAILY')builder.everyDays(1).create();else builder.everyWeeks(1).create();
  PropertiesService.getScriptProperties().setProperty('BACKUP_FREQUENCY',frequency);
  audit_(u.userId,'BACKUP_SCHEDULE_CONFIGURED','Settings','BACKUP_FREQUENCY',{}, {frequency});
  return {message:frequency+' automatic database backups have been scheduled.'};
}
function scheduledBackup_(){backupDatabase_();}

function financialReport_(token,d){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER','AUDITOR']);
  d=d||{};const from=String(d.from||''),to=String(d.to||'');
  const validDate=s=>!s||/^\d{4}-\d{2}-\d{2}$/.test(s);
  if(!validDate(from)||!validDate(to)||(from&&to&&from>to))throw Error('Choose a valid report date range.');
  const all=rows_('Transactions').filter(t=>t.status==='POSTED'),members=rows_('Members');
  const day=t=>String(t.createdAt||'').slice(0,10);
  const inPeriod=t=>(!from||day(t)>=from)&&(!to||day(t)<=to);
  const before=t=>!!from&&day(t)<from;
  const summaries=rows_('Ledgers').map(l=>{
    const allLedger=all.filter(t=>t.ledger===l.ledgerName),prior=allLedger.filter(before),period=allLedger.filter(inPeriod);
    const opening=Number(l.openingBalance||0)+prior.reduce((s,t)=>s+(t.direction==='IN'?1:-1)*Number(t.amount||0),0);
    const credits=period.filter(t=>t.direction==='IN').reduce((s,t)=>s+Number(t.amount||0),0);
    const debits=period.filter(t=>t.direction==='OUT').reduce((s,t)=>s+Number(t.amount||0),0);
    return {ledger:l.ledgerName,openingBalance:opening,credits,debits,balance:opening+credits-debits,transactionCount:period.length};
  });
  const periodTransactions=all.filter(inPeriod);
  const transactions=periodTransactions.slice(-1000).reverse().map(t=>({date:day(t),ledger:t.ledger,direction:t.direction,amount:Number(t.amount||0),category:t.category||'',reference:t.reference||''}));
  const contributionGroups={};
  periodTransactions.filter(t=>t.ledger===LEDGER_NAMES[0]&&t.memberId).forEach(t=>{
    const id=String(t.memberId);if(!contributionGroups[id]){const m=members.find(x=>x.memberId===id)||{};contributionGroups[id]={memberName:m.fullName||'Member',credits:0,debits:0,transactionCount:0};}
    const g=contributionGroups[id];if(t.direction==='IN')g.credits+=Number(t.amount||0);else g.debits+=Number(t.amount||0);g.transactionCount++;
  });
  const memberContributions=Object.keys(contributionGroups).map(id=>({memberName:contributionGroups[id].memberName,credits:contributionGroups[id].credits,debits:contributionGroups[id].debits,net:contributionGroups[id].credits-contributionGroups[id].debits,transactionCount:contributionGroups[id].transactionCount}));
  const loanAccounts=rows_('Loans').map(l=>({memberName:(members.find(m=>m.memberId===l.memberId)||{}).fullName||'Member',principal:Number(l.principal||0),outstanding:Number(l.outstanding||0),status:l.status,dueDate:l.dueDate||'',termMonths:Number(l.termMonths||0)}));
  const requestBreakdown=rows_('Requests').filter(r=>['LOAN','WELFARE','EXPENSE'].includes(r.requestType)&&inPeriod({createdAt:r.createdAt})).slice(-1000).reverse().map(r=>({date:String(r.createdAt||'').slice(0,10),type:r.requestType,memberName:r.requestType==='EXPENSE'?'Cooperative expense':(members.find(m=>m.memberId===r.memberId)||{}).fullName||'Member',amount:Number(r.amount||0),status:r.status,purpose:r.purpose||''}));
  return {from,to,summaries,transactions,memberContributions,loanAccounts,requestBreakdown};
}
function auditLog_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','AUDITOR']);
  return rows_('AuditLog').slice(-150).reverse().map(x=>({date:x.createdAt,actor:x.actorId,action:x.action,entityType:x.entityType,entityId:x.entityId,note:x.afterJson}));
}



function secret_(key){const p=PropertiesService.getScriptProperties();let v=p.getProperty(key);if(!v){v=uid_()+uid_()+uid_();p.setProperty(key,v);}return v;}
function hashPassword_(password,salt){
  let value=hash_(String(password)+'|'+secret_('PASSWORD_PEPPER'),salt);
  for(let i=0;i<10000;i++)value=hash_(value,salt+'|'+i);
  return value;
}
function verifyPassword_(password,user){
  if(user.passwordVersion==='ITERATED-SHA256-10000')return hashPassword_(password,user.passwordSalt)===user.passwordHash;
  return hash_(password,user.passwordSalt)===user.passwordHash;
}
function createSession_(userId){
  const token=uid_()+uid_()+uid_(),now=new Date();
  add_('Sessions',{sessionId:uid_(),userId,tokenHash:hash_(token,secret_('SESSION_PEPPER')),createdAt:now.toISOString(),expiresAt:new Date(now.getTime()+SESSION_SECONDS*1000).toISOString(),revokedAt:''});
  return token;
}
function requestPasswordReset_(d){
  const email=String(d.email||'').trim().toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(email))throw Error('Enter a valid email address.');
  const throttle=CacheService.getScriptCache(),key='password-reset:'+hash_(email,'reset');
  const sent=Number(throttle.get(key)||0);if(sent>=3)throw Error('Too many reset requests. Please wait 15 minutes before trying again.');
  throttle.put(key,String(sent+1),900);
  const u=rows_('Users').find(x=>x.email===email&&x.status==='ACTIVE');
  if(u){
    const code=uid_().replace(/[^A-Za-z0-9]/g,'').slice(0,8).toUpperCase(),salt=uid_(),now=new Date();
    add_('PasswordResets',{resetId:uid_(),userId:u.userId,email,codeHash:hash_(code,salt),salt,expiresAt:new Date(now.getTime()+15*60*1000).toISOString(),attempts:0,usedAt:'',createdAt:now.toISOString()});
    MailApp.sendEmail({to:email,subject:'Cooperative account password reset',body:'Your password reset code is '+code+'. It expires in 15 minutes. If you did not request this, ignore this email.'});
    audit_(u.userId,'PASSWORD_RESET_REQUESTED','User',u.userId,{},{requestedAt:now.toISOString()});
  }
  return {message:'If an active account matches that email, a password reset code has been sent.'};
}
function completePasswordReset_(d){return locked_(function(){
  const email=String(d.email||'').trim().toLowerCase(),code=String(d.code||'').trim().toUpperCase(),password=String(d.newPassword||'');
  if(!/^\S+@\S+\.\S+$/.test(email)||code.length<6||password.length<12)throw Error('Enter your email, reset code and a new password of at least 12 characters.');
  const u=rows_('Users').find(x=>x.email===email&&x.status==='ACTIVE');if(!u)throw Error('The reset request is invalid or expired.');
  const reset=rows_('PasswordResets').filter(x=>x.userId===u.userId&&!x.usedAt).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  if(!reset||new Date(reset.expiresAt).getTime()<=Date.now()||Number(reset.attempts||0)>=5)throw Error('The reset request is invalid or expired.');
  if(hash_(code,reset.salt)!==reset.codeHash){update_('PasswordResets','resetId',reset.resetId,{attempts:Number(reset.attempts||0)+1});throw Error('The reset code is incorrect or expired.');}
  const salt=uid_(),now=new Date().toISOString();
  update_('Users','userId',u.userId,{passwordHash:hashPassword_(password,salt),passwordSalt:salt,passwordVersion:'ITERATED-SHA256-10000'});
  rows_('PasswordResets').filter(x=>x.userId===u.userId&&!x.usedAt).forEach(x=>update_('PasswordResets','resetId',x.resetId,{usedAt:now}));
  rows_('Sessions').filter(s=>s.userId===u.userId&&!s.revokedAt).forEach(s=>update_('Sessions','sessionId',s.sessionId,{revokedAt:now}));
  audit_(u.userId,'PASSWORD_RESET_COMPLETED','User',u.userId,{},{resetAt:now});
  return {message:'Password changed successfully. Please sign in with your new password.'};
});}



function listLoanReminders_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','TREASURER']);
  return rows_('Loans').filter(l=>l.status==='ACTIVE'&&Number(l.outstanding||0)>0).map(l=>({loanId:l.loanId,memberName:(rows_('Members').find(m=>m.memberId===l.memberId)||{}).fullName||'Member',outstanding:Number(l.outstanding||0),dueDate:l.dueDate||'',reminderDays:Number(l.reminderDays||0)}));
}
function setLoanReminder_(token,d){return locked_(function(){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','TREASURER']);
  const loan=rows_('Loans').find(l=>l.loanId===String(d.loanId||'')&&l.status==='ACTIVE'&&Number(l.outstanding||0)>0);
  if(!loan)throw Error('Active loan not found.');
  const dueDate=String(d.dueDate||''),days=Number(d.reminderDays);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)||!Number.isInteger(days)||days<0||days>30)throw Error('Enter a valid due date and reminder lead time from 0 to 30 days.');
  update_('Loans','loanId',loan.loanId,{dueDate,reminderDays:days,reminderSentAt:''});
  audit_(u.userId,'LOAN_REPAYMENT_REMINDER_SET','Loan',loan.loanId,{dueDate:loan.dueDate||'',reminderDays:loan.reminderDays||0},{dueDate,reminderDays:days});
  return {message:'Repayment reminder saved. No repayment amount or interest has been assumed.'};
});}
function configureLoanReminders_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);
  if(activeDatabaseId_()!==PropertiesService.getScriptProperties().getProperty('COOP_DB_ID'))throw Error('Automatic loan reminders for additional organisations are not enabled yet.');
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='scheduledLoanReminders_').forEach(t=>ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('scheduledLoanReminders_').timeBased().everyDays(1).create();
  audit_(u.userId,'LOAN_REMINDERS_SCHEDULED','Settings','LOAN_REMINDERS',{}, {frequency:'DAILY'});
  return {message:'Daily loan repayment reminders have been scheduled.'};
}
function scheduledLoanReminders_(){return locked_(function(){
  const today=Utilities.formatDate(new Date(),Session.getScriptTimeZone(),'yyyy-MM-dd');
  rows_('Loans').filter(l=>l.status==='ACTIVE'&&Number(l.outstanding||0)>0&&l.dueDate&&!l.reminderSentAt).forEach(l=>{
    const due=String(l.dueDate).slice(0,10),days=Math.floor((new Date(due+'T00:00:00').getTime()-new Date(today+'T00:00:00').getTime())/86400000);
    if(days<=Number(l.reminderDays||0)){
      notifyUser_(l.memberId,days<0?'Loan repayment overdue':'Loan repayment reminder',days<0?'Your loan repayment due date has passed. Please contact the cooperative Treasurer.':'Your loan repayment is due on '+due+'. Please contact the cooperative Treasurer if you need clarification.','Loan',l.loanId);
      update_('Loans','loanId',l.loanId,{reminderSentAt:new Date().toISOString()});
      audit_('SYSTEM','LOAN_REPAYMENT_REMINDER_SENT','Loan',l.loanId,{}, {dueDate:due,daysUntilDue:days});
    }
  });
});}

function listAnnouncements_(token){
  auth_(token);const now=Date.now();
  return rows_('Announcements').filter(a=>active_(a.active)&&(!a.expiresAt||new Date(a.expiresAt).getTime()>=now)).slice(-50).reverse().map(a=>({announcementId:a.announcementId,title:a.title,message:a.message,createdAt:a.createdAt,expiresAt:a.expiresAt||''}));
}
function adminCreateAnnouncement_(token,d){return locked_(function(){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);
  const title=String(d.title||'').trim(),message=String(d.message||'').trim(),expiresAt=String(d.expiresAt||'').trim();
  if(title.length<3||title.length>100||message.length<5||message.length>2000)throw Error('Enter an announcement title and message (5–2,000 characters).');
  if(expiresAt&&!/^\d{4}-\d{2}-\d{2}$/.test(expiresAt))throw Error('Enter a valid expiry date or leave it blank.');
  const id=uid_(),now=new Date().toISOString();
  add_('Announcements',{announcementId:id,title,message,createdBy:u.userId,createdAt:now,expiresAt:expiresAt?new Date(expiresAt+'T23:59:59').toISOString():'',active:true});
  notifyAllActiveUsers_('Cooperative announcement: '+title,message,'Announcement',id);
  audit_(u.userId,'ANNOUNCEMENT_CREATED','Announcement',id,{}, {title,expiresAt});
  return {message:'Announcement published to active members.',announcementId:id};
});}
function adminSetAnnouncement_(token,d){return locked_(function(){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);
  const a=rows_('Announcements').find(x=>x.announcementId===String(d.announcementId||''));if(!a)throw Error('Announcement not found.');
  const active=!!d.active;update_('Announcements','announcementId',a.announcementId,{active});
  audit_(u.userId,'ANNOUNCEMENT_STATUS_CHANGED','Announcement',a.announcementId,{active:active_(a.active)},{active});
  return {message:active?'Announcement reactivated.':'Announcement archived.'};
});}
function notifyAllActiveUsers_(title,message,entityType,entityId){
  rows_('Users').filter(u=>u.status==='ACTIVE').forEach(u=>add_('Notifications',{notificationId:uid_(),userId:u.userId,audienceRole:'',title:String(title),message:String(message),entityType:entityType||'',entityId:entityId||'',createdAt:new Date().toISOString(),readAt:''}));
}

function notifyUserId_(userId,title,message,entityType,entityId){if(!userId)return;const u=rows_('Users').find(x=>x.userId===userId&&x.status==='ACTIVE');if(u)add_('Notifications',{notificationId:uid_(),userId:u.userId,audienceRole:'',title:String(title),message:String(message),entityType:entityType||'',entityId:entityId||'',createdAt:new Date().toISOString(),readAt:''});}
function notifyUser_(memberId,title,message,entityType,entityId){
  if(!memberId)return;
  rows_('Users').filter(x=>x.memberId===memberId&&x.status==='ACTIVE').forEach(u=>add_('Notifications',{notificationId:uid_(),userId:u.userId,audienceRole:'',title:String(title),message:String(message),entityType:entityType||'',entityId:entityId||'',createdAt:new Date().toISOString(),readAt:''}));
}
function notifyRoles_(roleNames,title,message,entityType,entityId){
  const activeUsers=rows_('Users').filter(x=>x.status==='ACTIVE');
  activeUsers.forEach(u=>{const roles=rolesForMember_(u.memberId);if(roleNames.some(r=>roles.includes(r)))add_('Notifications',{notificationId:uid_(),userId:u.userId,audienceRole:'',title:String(title),message:String(message),entityType:entityType||'',entityId:entityId||'',createdAt:new Date().toISOString(),readAt:''});});
}
function myNotifications_(token){
  const u=auth_(token),ids=rows_('Notifications').filter(n=>n.userId===u.userId);
  return ids.slice(-100).reverse().map(n=>({notificationId:n.notificationId,title:n.title,message:n.message,entityType:n.entityType,entityId:n.entityId,createdAt:n.createdAt,read:!!n.readAt}));
}
function markNotificationRead_(token,d){
  const u=auth_(token),n=rows_('Notifications').find(x=>x.notificationId===String(d.notificationId||'')&&x.userId===u.userId);
  if(!n)throw Error('Notification not found.');
  if(!n.readAt)update_('Notifications','notificationId',n.notificationId,{readAt:new Date().toISOString()});
  return {message:'Notification marked as read.'};
}


function authorizeMailApp(){return MailApp.getRemainingDailyQuota();}
function restoreDatabaseFromBackup(){
  const props=PropertiesService.getScriptProperties(),backupId=String(props.getProperty('RESTORE_BACKUP_FILE_ID')||''),currentId=String(props.getProperty('COOP_DB_ID')||'');
  if(!backupId)throw Error('Set RESTORE_BACKUP_FILE_ID in Script Properties to the exact Google Sheets backup file ID first.');
  if(!currentId||backupId===currentId)throw Error('The selected backup is missing or is already the active database.');
  const backup=SpreadsheetApp.openById(backupId),names=Object.keys(T);
  names.forEach(name=>{const sheet=backup.getSheetByName(name);if(!sheet)throw Error('Backup is missing the required sheet: '+name);const headers=sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0].map(String);const missing=T[name].filter(k=>!headers.includes(k));if(missing.length)throw Error('Backup sheet '+name+' is missing required columns: '+missing.join(', '));});
  const snapshot=backupDatabase_();
  audit_('SCRIPT_OWNER','DATABASE_RESTORE_STARTED','DriveFile',backupId,{activeDatabaseId:currentId},{preRestoreSnapshot:snapshot.fileId});
  props.setProperty('COOP_DB_ID',backupId);
  try{const org=registryRows_('Organizations').find(o=>o.databaseId===currentId);if(org)registryUpdate_('Organizations','organizationId',org.organizationId,{databaseId:backupId});}catch(registryError){throw Error('Backup restored in script settings, but the organisation registry could not be updated. Contact the platform administrator before using the portal.');}
  audit_('SCRIPT_OWNER','DATABASE_RESTORED','DriveFile',backupId,{activeDatabaseId:currentId},{restoredAt:new Date().toISOString(),preRestoreSnapshot:snapshot.fileId});
  props.deleteProperty('RESTORE_BACKUP_FILE_ID');
  return 'Database restored from the selected backup. A pre-restore snapshot was saved in Drive: '+snapshot.name;
}


/* ---------------- Multi-organisation control plane ----------------
   Run setupMultiOrganizationPlatform() once from the Apps Script editor.
   It registers the existing COOP_DB_ID as the first organisation without
   moving, copying, or modifying its financial records. */
const PLATFORM_TABLES={
  Organizations:['organizationId','organizationCode','name','databaseId','driveFolderId','ownerEmail','status','createdAt','approvedAt','approvedBy'],
  OrganizationApplications:['applicationId','organizationName','organizationType','contactName','email','phone','purpose','status','createdAt','reviewedAt','reviewedBy','decisionNote','organizationId','organizationCode','ownerInviteHash','ownerInviteSalt','ownerInviteExpiresAt','ownerInviteClaimedAt','provisioningDatabaseId','provisioningFolderId'],
  PlatformAudit:['eventId','actorEmail','action','entityType','entityId','detailsJson','createdAt'],
  PlatformAdmins:['email','status','createdAt','createdBy']
};
function setupMultiOrganizationPlatform(){
  const props=PropertiesService.getScriptProperties();
  const tenantId=props.getProperty('COOP_DB_ID');
  if(!tenantId)throw Error('Run the existing setupDatabase() first.');
  const tenant=SpreadsheetApp.openById(tenantId);
  const adminUsers=rows_('Users').filter(u=>u.status==='ACTIVE'&&rows_('UserRoles').some(ur=>ur.userId===u.userId&&active_(ur.active)&&rows_('Roles').some(r=>r.roleId===ur.roleId&&r.roleName==='SUPER_ADMIN'&&active_(r.active))));
  if(!adminUsers.length)throw Error('Create the existing Super Administrator before setting up the platform.');
  let adminEmail=String(props.getProperty('PLATFORM_ADMIN_EMAIL')||adminUsers[0].email||'').trim().toLowerCase();
  if(!adminUsers.some(u=>String(u.email).toLowerCase()===adminEmail))throw Error('PLATFORM_ADMIN_EMAIL must match an active Super Administrator in the existing cooperative.');
  props.setProperty('PLATFORM_ADMIN_EMAIL',adminEmail);
  let registryId=props.getProperty('PLATFORM_DB_ID'),registry;
  if(registryId)registry=SpreadsheetApp.openById(registryId);
  else {registry=SpreadsheetApp.create('Cooperative Platform Registry');registryId=registry.getId();props.setProperty('PLATFORM_DB_ID',registryId);}
  Object.keys(PLATFORM_TABLES).forEach(name=>ensureTable_(registry,name,PLATFORM_TABLES[name]));
  if(!registryRows_('PlatformAdmins').some(x=>String(x.email).toLowerCase()===adminEmail))registryAdd_('PlatformAdmins',{email:adminEmail,status:'ACTIVE',createdAt:new Date().toISOString(),createdBy:'PLATFORM_SETUP'});
  const orgs=registryRows_('Organizations');
  if(!orgs.some(o=>o.databaseId===tenantId)){
    const code=String(props.getProperty('INITIAL_ORGANIZATION_CODE')||'COOP001').trim().toUpperCase();
    if(!/^[A-Z0-9-]{4,24}$/.test(code))throw Error('INITIAL_ORGANIZATION_CODE must be 4 to 24 letters, numbers or hyphens.');
    const name=String(props.getProperty('INITIAL_ORGANIZATION_NAME')||'Existing Cooperative').trim();
    if(registryRows_('Organizations').some(o=>String(o.organizationCode).toUpperCase()===code))throw Error('INITIAL_ORGANIZATION_CODE is already assigned to another organisation. Choose a unique code.');
    const folder=DriveApp.createFolder(name+' Cooperative Files');
    DriveApp.getFileById(tenantId).moveTo(folder);
    registryAdd_('Organizations',{organizationId:uid_(),organizationCode:code,name,databaseId:tenantId,driveFolderId:folder.getId(),ownerEmail:adminEmail,status:'ACTIVE',createdAt:new Date().toISOString(),approvedAt:new Date().toISOString(),approvedBy:'PLATFORM_SETUP'});
  }
  Logger.log('Multi-organisation platform registry ready: '+registry.getUrl());
  Logger.log('Initial organisation code: '+String(props.getProperty('INITIAL_ORGANIZATION_CODE')||'COOP001'));
  Logger.log('Platform administrator: '+adminEmail);
  return registry.getUrl();
}
function ensureTable_(ss,name,headers){
  let sh=ss.getSheetByName(name)||ss.insertSheet(name);
  if(!sh.getLastRow())sh.appendRow(headers);
  else {const current=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String),missing=headers.filter(h=>!current.includes(h));if(missing.length)sh.getRange(1,sh.getLastColumn()+1,1,missing.length).setValues([missing]);}
  sh.setFrozenRows(1);
}
function platformRegistry_(){
  const id=PropertiesService.getScriptProperties().getProperty('PLATFORM_DB_ID');
  if(!id)throw Error('Platform registry is not configured. Run setupMultiOrganizationPlatform() first.');
  return SpreadsheetApp.openById(id);
}
function registryRows_(name){
  const sh=platformRegistry_().getSheetByName(name);if(!sh||sh.getLastRow()<2)return[];
  const data=sh.getDataRange().getValues(),headers=data.shift();
  return data.filter(r=>r.some(v=>v!=='')).map(r=>headers.reduce((o,k,i)=>(o[k]=r[i],o),{}));
}
function registryAdd_(name,obj){
  const sh=platformRegistry_().getSheetByName(name);if(!sh)throw Error('Platform registry table missing: '+name);
  const h=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String);
  sh.appendRow(h.map(k=>obj[k]===undefined?'':obj[k]));
}
function registryUpdate_(name,key,value,patch){
  const sh=platformRegistry_().getSheetByName(name),data=sh.getDataRange().getValues(),h=data[0],c=h.indexOf(key);
  for(let i=1;i<data.length;i++)if(String(data[i][c])===String(value)){Object.keys(patch).forEach(k=>{const j=h.indexOf(k);if(j>=0)sh.getRange(i+1,j+1).setValue(patch[k]);});return true;}
  return false;
}
function resolveOrganizationDatabase_(code){
  if(!/^[A-Z0-9-]{4,24}$/.test(String(code||'').trim().toUpperCase()))throw Error('Enter your organisation code to continue.');
  const org=registryRows_('Organizations').find(o=>String(o.organizationCode).toUpperCase()===String(code).toUpperCase());
  if(!org||org.status!=='ACTIVE')throw Error('Organisation code not found or organisation is not active.');
  if(!org.databaseId)throw Error('Organisation database is not ready. Contact the platform administrator.');
  return String(org.databaseId);
}
function applyOrganization_(d){
  if(!PropertiesService.getScriptProperties().getProperty('PLATFORM_DB_ID'))throw Error('The platform is not ready to receive applications.');
  const name=String(d.organizationName||'').trim(),type=String(d.organizationType||'').trim(),contact=String(d.contactName||'').trim(),email=String(d.email||'').trim().toLowerCase(),phone=String(d.phone||'').trim(),purpose=String(d.purpose||'').trim();
  if(name.length<3||name.length>120||contact.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||phone.length<7)throw Error('Enter the organisation name, contact person, valid email and phone number.');
  const cache=CacheService.getScriptCache(),throttleKey='org-application:'+hash_(email,'org-application'),attempts=Number(cache.get(throttleKey)||0);if(attempts>=3)throw Error('Too many organisation applications from this email. Please try again later.');cache.put(throttleKey,String(attempts+1),3600);
  const pending=registryRows_('OrganizationApplications').find(a=>a.email===email&&a.status==='PENDING');
  if(pending)throw Error('An organisation application from this email is already awaiting review.');
  const id=uid_(),now=new Date().toISOString();
  registryAdd_('OrganizationApplications',{applicationId:id,organizationName:name,organizationType:type,contactName:contact,email,phone,purpose,status:'PENDING',createdAt:now});
  return {status:'PENDING',message:'Organisation application received. The platform administrator will review it.'};
}
function platformAdmin_(token){
  const u=auth_(token),allowed=String(PropertiesService.getScriptProperties().getProperty('PLATFORM_ADMIN_EMAIL')||'').trim().toLowerCase();
  const grant=registryRows_('PlatformAdmins').find(x=>String(x.email).toLowerCase()===String(u.email).toLowerCase()&&x.status==='ACTIVE');
  if(!allowed||String(u.email).toLowerCase()!==allowed||!grant)throw Error('Only an active platform administrator can perform this action.');
  requireRole_(u,['SUPER_ADMIN']);
  return u;
}
function platformListApplications_(token){
  platformAdmin_(token);
  return registryRows_('OrganizationApplications').slice(-200).reverse().map(a=>({applicationId:a.applicationId,organizationName:a.organizationName,organizationType:a.organizationType,contactName:a.contactName,email:a.email,phone:a.phone,purpose:a.purpose,status:a.status,createdAt:a.createdAt,organizationCode:a.organizationCode||'',ownerInviteClaimedAt:a.ownerInviteClaimedAt||''}));
}
function platformListOrganizations_(token){
  platformAdmin_(token);
  return registryRows_('Organizations').slice(-300).reverse().map(o=>({organizationId:o.organizationId,organizationCode:o.organizationCode,name:o.name,ownerEmail:o.ownerEmail,status:o.status,createdAt:o.createdAt,approvedAt:o.approvedAt}));
}
function platformSetOrganizationStatus_(token,d){
  const actor=platformAdmin_(token),org=registryRows_('Organizations').find(o=>o.organizationId===String(d.organizationId||''));
  if(!org)throw Error('Organisation not found.');
  const status=String(d.status||'').toUpperCase();
  if(!['ACTIVE','SUSPENDED','ARCHIVED'].includes(status))throw Error('Choose ACTIVE, SUSPENDED or ARCHIVED.');
  if(org.status===status)return {message:'Organisation already has that status.'};
  if(org.databaseId===PropertiesService.getScriptProperties().getProperty('COOP_DB_ID')&&status!=='ACTIVE')throw Error('The initial platform administration organisation cannot be suspended or archived.');
  if(org.status==='ARCHIVED'&&status!=='ARCHIVED')throw Error('An archived organisation cannot be reactivated.');
  if(status==='ARCHIVED'&&org.status==='ACTIVE')throw Error('Suspend the organisation before archiving it.');
  registryUpdate_('Organizations','organizationId',org.organizationId,{status});
  if(status!=='ACTIVE'&&org.databaseId){
    const sh=SpreadsheetApp.openById(org.databaseId).getSheetByName('Sessions');
    if(sh&&sh.getLastRow()>1){
      const values=sh.getDataRange().getValues(),headers=values[0],revoked=headers.indexOf('revokedAt');
      if(revoked>=0)for(let i=1;i<values.length;i++)if(!values[i][revoked])sh.getRange(i+1,revoked+1).setValue(new Date().toISOString());
    }
  }
  const now=new Date().toISOString();
  registryAdd_('PlatformAudit',{eventId:uid_(),actorEmail:actor.email,action:'ORGANIZATION_STATUS_CHANGED',entityType:'Organization',entityId:org.organizationId,detailsJson:JSON.stringify({from:org.status,to:status}),createdAt:now});
  return {message:'Organisation '+org.organizationCode+' is now '+status+'.'};
}
function createTenantDatabase_(organizationName,applicationId){
  let app=registryRows_('OrganizationApplications').find(x=>x.applicationId===applicationId);
  if(!app)throw Error('Organisation application was not found during provisioning.');
  let databaseId=String(app.provisioningDatabaseId||''),ss;
  if(databaseId)ss=SpreadsheetApp.openById(databaseId);
  else {
    ss=SpreadsheetApp.create(organizationName+' Cooperative Database');
    databaseId=ss.getId();
    registryUpdate_('OrganizationApplications','applicationId',applicationId,{status:'PROVISIONING',provisioningDatabaseId:databaseId});
  }
  Object.keys(T).forEach(name=>ensureTable_(ss,name,T[name]));
  const roleSheet=ss.getSheetByName('Roles');
  const existingRoles=roleSheet.getLastRow()>1?roleSheet.getRange(2,1,roleSheet.getLastRow()-1,roleSheet.getLastColumn()).getValues().map(r=>String(r[1])):[];
  ROLE_NAMES.filter(role=>!existingRoles.includes(role)).forEach(role=>roleSheet.appendRow([uid_(),role,role.replace(/_/g,' '),true]));
  const ledgerSheet=ss.getSheetByName('Ledgers');
  const existingLedgers=ledgerSheet.getLastRow()>1?ledgerSheet.getRange(2,1,ledgerSheet.getLastRow()-1,ledgerSheet.getLastColumn()).getValues().map(r=>String(r[1])):[];
  LEDGER_NAMES.filter(name=>!existingLedgers.includes(name)).forEach(name=>ledgerSheet.appendRow([uid_(),name,0,true]));
  app=registryRows_('OrganizationApplications').find(x=>x.applicationId===applicationId);
  let folderId=String(app.provisioningFolderId||'');
  if(!folderId){const folder=DriveApp.createFolder(organizationName+' Cooperative Files');folderId=folder.getId();registryUpdate_('OrganizationApplications','applicationId',applicationId,{provisioningFolderId:folderId});}
  DriveApp.getFileById(databaseId).moveTo(DriveApp.getFolderById(folderId));
  return {databaseId,driveFolderId:folderId};
}
function platformReviewApplication_(token,d){
  const actor=platformAdmin_(token),app=registryRows_('OrganizationApplications').find(a=>a.applicationId===String(d.applicationId||''));
  if(!app||!['PENDING','PROVISIONING'].includes(app.status))throw Error('Pending organisation application not found.');
  const decision=String(d.decision||'').toUpperCase(),note=String(d.note||'').trim(),now=new Date().toISOString();
  if(!['APPROVE','REJECT'].includes(decision))throw Error('Choose APPROVE or REJECT.');
  if(decision==='REJECT'){
    if(app.status!=='PENDING')throw Error('A workspace that has started provisioning cannot be rejected here.');
    if(note.length<3)throw Error('Enter a brief reason for rejecting this application.');
    registryUpdate_('OrganizationApplications','applicationId',app.applicationId,{status:'REJECTED',reviewedAt:now,reviewedBy:actor.userId,decisionNote:note});
    registryAdd_('PlatformAudit',{eventId:uid_(),actorEmail:actor.email,action:'ORGANIZATION_APPLICATION_REJECTED',entityType:'Application',entityId:app.applicationId,detailsJson:JSON.stringify({email:app.email,note}),createdAt:now});
    return {message:'Organisation application rejected.'};
  }
  if(app.status==='PENDING')registryUpdate_('OrganizationApplications','applicationId',app.applicationId,{status:'PROVISIONING',reviewedAt:now,reviewedBy:actor.userId});
  const provision=createTenantDatabase_(app.organizationName,app.applicationId);
  let org=registryRows_('Organizations').find(o=>o.databaseId===provision.databaseId),code=app.organizationCode||'';
  if(!org){
    if(!code){do{code=(app.organizationName.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5)||'ORG')+'-'+uid_().replace(/-/g,'').slice(0,4).toUpperCase();}while(registryRows_('Organizations').some(o=>o.organizationCode===code));}
    const organizationId=uid_();
    registryAdd_('Organizations',{organizationId,organizationCode:code,name:app.organizationName,databaseId:provision.databaseId,driveFolderId:provision.driveFolderId,ownerEmail:app.email,status:'ACTIVE',createdAt:now,approvedAt:now,approvedBy:actor.userId});
    registryUpdate_('OrganizationApplications','applicationId',app.applicationId,{organizationCode:code,organizationId});
  }else code=org.organizationCode;
  const latest=registryRows_('OrganizationApplications').find(a=>a.applicationId===app.applicationId);
  const invite=latest.ownerInviteHash&&!latest.ownerInviteClaimedAt?'':uid_().replace(/-/g,'').slice(0,12).toUpperCase(),salt=uid_();
  const invitePatch={status:'APPROVED',reviewedAt:now,reviewedBy:actor.userId,organizationCode:code,organizationId:org?org.organizationId:latest.organizationId};
  if(invite){invitePatch.ownerInviteHash=hash_(invite,salt);invitePatch.ownerInviteSalt=salt;invitePatch.ownerInviteExpiresAt=new Date(Date.now()+24*60*60*1000).toISOString();}
  registryUpdate_('OrganizationApplications','applicationId',app.applicationId,invitePatch);
  registryAdd_('PlatformAudit',{eventId:uid_(),actorEmail:actor.email,action:'ORGANIZATION_PROVISIONED',entityType:'Organization',entityId:invitePatch.organizationId,detailsJson:JSON.stringify({organizationCode:code,databaseId:provision.databaseId,driveFolderId:provision.driveFolderId}),createdAt:now});
  if(invite)MailApp.sendEmail({to:app.email,subject:'Your cooperative workspace is approved',body:'Your organisation '+app.organizationName+' has been approved.\\nOrganisation code: '+code+'\\nOne-time administrator invitation code: '+invite+'\\nClaim your organisation administrator account within 24 hours. Use the organisation code and invitation code in the cooperative portal.'});
  return {message:invite?'Organisation approved and its separate database and Drive folder have been created. The administrator invitation has been emailed.':'Organisation provisioning completed. Use the resend invitation action to issue an administrator invitation.',organizationCode:code};
}
function platformResendOwnerInvite_(token,d){
  const actor=platformAdmin_(token),app=registryRows_('OrganizationApplications').find(a=>a.applicationId===String(d.applicationId||''));
  if(!app||app.status!=='APPROVED'||app.ownerInviteClaimedAt)throw Error('An approved, unclaimed organisation invitation was not found.');
  const org=registryRows_('Organizations').find(o=>o.organizationId===app.organizationId&&o.status==='ACTIVE');if(!org)throw Error('Organisation workspace is not active.');
  const invite=uid_().replace(/-/g,'').slice(0,12).toUpperCase(),salt=uid_(),now=new Date().toISOString();
  registryUpdate_('OrganizationApplications','applicationId',app.applicationId,{ownerInviteHash:hash_(invite,salt),ownerInviteSalt:salt,ownerInviteExpiresAt:new Date(Date.now()+24*60*60*1000).toISOString()});
  MailApp.sendEmail({to:app.email,subject:'Your cooperative administrator invitation',body:'Your organisation workspace is ready.\\nOrganisation code: '+org.organizationCode+'\\nOne-time administrator invitation code: '+invite+'\\nThis code expires in 24 hours.'});
  registryAdd_('PlatformAudit',{eventId:uid_(),actorEmail:actor.email,action:'OWNER_INVITATION_RESENT',entityType:'Application',entityId:app.applicationId,detailsJson:JSON.stringify({organizationCode:org.organizationCode}),createdAt:now});
  return {message:'A fresh administrator invitation has been emailed.'};
}
function claimOrganizationAdmin_(d){
  const code=String(d.organizationCode||'').trim().toUpperCase(),invite=String(d.inviteCode||'').trim().toUpperCase(),name=String(d.fullName||'').trim(),password=String(d.password||''),email=String(d.email||'').trim().toLowerCase();
  if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<12||!invite)throw Error('Enter your name, application email, invitation code and a password of at least 12 characters.');
  const app=registryRows_('OrganizationApplications').find(a=>a.organizationCode===code&&a.status==='APPROVED'&&a.email===email&&!a.ownerInviteClaimedAt);
  if(!app||new Date(app.ownerInviteExpiresAt).getTime()<=Date.now()||hash_(invite,app.ownerInviteSalt)!==app.ownerInviteHash)throw Error('The administrator invitation is invalid, expired or already used.');
  const existing=rows_('Users').find(u=>String(u.email).toLowerCase()===email);if(existing)throw Error('An account with this email already exists in this organisation.');
  const memberId=uid_(),userId=uid_(),salt=uid_(),now=new Date().toISOString();
  add_('Members',{memberId,fullName:name,email,phone:'',status:'ACTIVE',joinedAt:now,approvalStatus:'APPROVED',approvedAt:now,approvedBy:'PLATFORM_INVITATION'});
  add_('Users',{userId,memberId,email,passwordHash:hashPassword_(password,salt),passwordSalt:salt,passwordVersion:'ITERATED-SHA256-10000',status:'ACTIVE'});
  const role=rows_('Roles').find(r=>r.roleName==='SUPER_ADMIN');if(!role)throw Error('Tenant administrator role is missing.');
  add_('UserRoles',{userId,roleId:role.roleId,assignedBy:'PLATFORM_INVITATION',assignedAt:now,active:true});
  audit_(userId,'ORGANIZATION_OWNER_ACTIVATED','User',userId,{}, {email,organizationCode:code});
  registryUpdate_('OrganizationApplications','applicationId',app.applicationId,{ownerInviteClaimedAt:now});
  return {message:'Organisation administrator account created. You can now sign in.',organizationCode:code};
}

function active_(v){return v===true||String(v).toLowerCase()==='true'||String(v)==='1';}
function activeDatabaseId_(){const id=REQUEST_DB_ID||PropertiesService.getScriptProperties().getProperty('COOP_DB_ID');if(!id)throw Error('Database is not configured. Run setupDatabase() or activate an organisation first.');return id;}
function rows_(n){const s=SpreadsheetApp.openById(activeDatabaseId_()).getSheetByName(n);if(!s||s.getLastRow()<2)return[];const a=s.getDataRange().getValues(),h=a.shift();return a.filter(r=>r.some(v=>v!=='')).map(r=>h.reduce((o,k,i)=>(o[k]=r[i],o),{}));}
function add_(n,o){const s=SpreadsheetApp.openById(activeDatabaseId_()).getSheetByName(n);if(!s)throw Error('Database sheet not found: '+n);const headers=s.getRange(1,1,1,s.getLastColumn()).getValues()[0].map(String);s.appendRow(headers.map(k=>o[k]===undefined?'':o[k]));}
function update_(n,k,v,p){const s=SpreadsheetApp.openById(activeDatabaseId_()).getSheetByName(n),a=s.getDataRange().getValues(),h=a[0],c=h.indexOf(k);for(let i=1;i<a.length;i++)if(String(a[i][c])===String(v)){Object.keys(p).forEach(f=>{const j=h.indexOf(f);if(j>=0)s.getRange(i+1,j+1).setValue(p[f]);});return;}}
function audit_(actor,action,type,id,before,after){add_('AuditLog',{eventId:uid_(),actorId:actor,action,entityType:type,entityId:id,beforeJson:JSON.stringify(before),afterJson:JSON.stringify(after),createdAt:new Date().toISOString()});}
function uid_(){return Utilities.getUuid();}function hash_(v,s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s)+'|'+String(v)).map(b=>(b+256).toString(16).slice(-2)).join('');}