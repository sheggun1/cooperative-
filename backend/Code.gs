/* Cooperative API v0.1.0. Run setupDatabase(), then createInitialAdmin(). */
const V='0.1.0', SESSION_SECONDS=21600;
const T={Members:['memberId','staffNo','fullName','email','phone','status','joinedAt'],Users:['userId','memberId','email','passwordHash','passwordSalt','status','lastLoginAt'],Roles:['roleId','roleName','description','active'],UserRoles:['userId','roleId','assignedBy','assignedAt','active'],Requests:['requestId','memberId','requestType','amount','category','purpose','status','createdAt','idempotencyKey'],Transactions:['transactionId','memberId','ledger','direction','amount','category','reference','status','createdAt','verifiedBy','approvedBy'],Ledgers:['ledgerId','ledgerName','openingBalance','active'],BankAlerts:['alertId','direction','amount','bankReference','narration','transactionDate','recordedBy','evidenceFileId','reconciliationStatus'],Approvals:['approvalId','requestId','stage','decision','actorId','note','createdAt'],Loans:['loanId','memberId','principal','interestRate','termMonths','approvedAmount','outstanding','status'],Repayments:['repaymentId','loanId','amount','transactionId','paymentDate'],WelfareCases:['caseId','memberId','amountRequested','reason','status','decision'],AuditLog:['eventId','actorId','action','entityType','entityId','beforeJson','afterJson','createdAt'],SyncInbox:['idempotencyKey','memberId','payloadHash','result','receivedAt'],Settings:['key','value','updatedBy','updatedAt']};
const ROLE_NAMES=['SUPER_ADMIN','CHAIRMAN','TREASURER','SECRETARY','LOAN_COMMITTEE','WELFARE_OFFICER','PAYMENT_VERIFIER','BANK_ALERT_OFFICER','AUDITOR','MEMBER'];
const LEDGER_NAMES=["Members' Savings & Contributions",'Loan Fund','Welfare Fund','General Expenses'];
function doGet(){return out({ok:true,app:'Staff Cooperative API',version:V});}
function doPost(e){
  try {
    const body=JSON.parse(e&&e.postData&&e.postData.contents||'{}'), d=body.data||{};
    let data;
    switch(body.action){
      case 'login': data=login_(d); break;
      case 'logout': data=logout_(body.token); break;
      case 'me': {const u=auth_(body.token);data={profile:profile_(u),summary:summary_(u)};break;}
      case 'submitRequest': data=submit_(body.token,d); break;
      case 'myTransactions': data=myTransactions_(body.token); break;
      case 'adminListMembers': data=adminListMembers_(body.token); break;
      case 'adminCreateMember': data=adminCreateMember_(body.token,d); break;
      case 'adminAssignRole': data=adminAssignRole_(body.token,d); break;
      case 'adminRevokeRole': data=adminRevokeRole_(body.token,d); break;
      case 'leaderListRequests': data=leaderListRequests_(body.token); break;
      case 'recordBankAlert': data=recordBankAlert_(body.token,d); break;
      case 'leaderListBankAlerts': data=leaderListBankAlerts_(body.token); break;
      case 'ledgerSummary': data=ledgerSummary_(body.token); break;
      default: throw Error('Unsupported action.');
    }
    return out({ok:true,data});
  } catch(err) { return out({ok:false,error:String(err.message||err)}); }
}
function out(x){return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);}
function setupDatabase(){let p=PropertiesService.getScriptProperties(),id=p.getProperty('COOP_DB_ID'),ss=id?SpreadsheetApp.openById(id):SpreadsheetApp.create('Staff Cooperative Database');p.setProperty('COOP_DB_ID',ss.getId());Object.keys(T).forEach(n=>{let s=ss.getSheetByName(n)||ss.insertSheet(n);if(!s.getLastRow())s.appendRow(T[n]);s.setFrozenRows(1);});const roleSh=ss.getSheetByName('Roles');const existing=rows_('Roles');ROLE_NAMES.forEach(n=>{if(!existing.some(r=>r.roleName===n))add_('Roles',{roleId:uid_(),roleName:n,description:n.replace(/_/g,' '),active:true});});LEDGER_NAMES.forEach(n=>{if(!rows_('Ledgers').some(r=>r.ledgerName===n))add_('Ledgers',{ledgerId:uid_(),ledgerName:n,openingBalance:0,active:true});});Logger.log('Database ready: '+ss.getUrl());return ss.getUrl();}
function createInitialAdmin(){const props=PropertiesService.getScriptProperties(),email=String(props.getProperty('INITIAL_ADMIN_EMAIL')||'').trim().toLowerCase(),pw=String(props.getProperty('INITIAL_ADMIN_PASSWORD')||'');if(!email||pw.length<12)throw Error('Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD (12+ characters) in Apps Script Project Settings → Script Properties first.');if(rows_('Users').some(u=>u.email===email))throw Error('Email already exists.');const mid=uid_(),id=uid_(),salt=uid_();add_('Members',{memberId:mid,fullName:'Cooperative Administrator',email,status:'ACTIVE',joinedAt:new Date().toISOString()});add_('Users',{userId:id,memberId:mid,email,passwordHash:hash_(pw,salt),passwordSalt:salt,status:'ACTIVE'});const role=rows_('Roles').find(r=>r.roleName==='SUPER_ADMIN');add_('UserRoles',{userId:id,roleId:role.roleId,assignedBy:'SYSTEM',assignedAt:new Date().toISOString(),active:true});audit_('SYSTEM','INITIAL_ADMIN_CREATED','User',id,{}, {email});props.deleteProperty('INITIAL_ADMIN_EMAIL');props.deleteProperty('INITIAL_ADMIN_PASSWORD');Logger.log('Administrator created: '+email+'. Temporary setup properties were cleared.');}
function login_(d){const email=String(d.email||'').trim().toLowerCase(),pw=String(d.password||''),u=rows_('Users').find(x=>x.email===email&&x.status==='ACTIVE');if(!u||hash_(pw,u.passwordSalt)!==u.passwordHash)throw Error('Invalid email or password.');const token=uid_()+uid_();CacheService.getScriptCache().put('s:'+token,u.userId,SESSION_SECONDS);update_('Users','userId',u.userId,{lastLoginAt:new Date().toISOString()});audit_(u.userId,'LOGIN','User',u.userId,{},{});return{token,profile:profile_(u),summary:summary_(u)};}
function logout_(token){if(token)CacheService.getScriptCache().remove('s:'+token);return{loggedOut:true};}
function auth_(token){const id=token&&CacheService.getScriptCache().get('s:'+token);if(!id)throw Error('Session expired. Please sign in again.');const u=rows_('Users').find(x=>x.userId===id&&x.status==='ACTIVE');if(!u)throw Error('Account unavailable.');return u;}
function profile_(u){const m=rows_('Members').find(x=>x.memberId===u.memberId)||{},roles=rows_('UserRoles').filter(x=>x.userId===u.userId&&active_(x.active)).map(x=>rows_('Roles').find(r=>r.roleId===x.roleId)).filter(Boolean).map(r=>r.roleName);return{name:m.fullName||u.email,email:u.email,roles:roles.length?roles:['MEMBER']};}
function summary_(u){const m=rows_('Members').find(x=>x.memberId===u.memberId)||{},tx=rows_('Transactions').filter(x=>x.memberId===m.memberId&&x.status==='POSTED'),s=tx.filter(x=>x.ledger===LEDGER_NAMES[0]).reduce((a,x)=>a+(x.direction==='IN'?1:-1)*Number(x.amount),0),l=rows_('Loans').filter(x=>x.memberId===m.memberId&&x.status==='ACTIVE').reduce((a,x)=>a+Number(x.outstanding||0),0),p=rows_('Requests').filter(x=>x.memberId===m.memberId&&x.status==='PENDING').length,result={mySavings:s.toLocaleString('en-NG',{style:'currency',currency:'NGN'}),loanBalance:l.toLocaleString('en-NG',{style:'currency',currency:'NGN'}),welfare:'—',pending:p,recent:[]};if(profile_(u).roles.some(r=>r!=='MEMBER'))result.cooperativeSummary='Total cooperative contributions recorded: '+totalContributions_().toLocaleString('en-NG',{style:'currency',currency:'NGN'});return result;}
function totalContributions_(){return rows_('Transactions').filter(t=>t.ledger===LEDGER_NAMES[0]&&t.direction==='IN'&&t.status==='POSTED').reduce((s,t)=>s+Number(t.amount||0),0);}
function myTransactions_(token){
  const u=auth_(token),own=rows_('Transactions').filter(t=>t.memberId===u.memberId&&t.status==='POSTED').slice(-30).reverse();
  return own.map(t=>({date:t.createdAt,ledger:t.ledger,direction:t.direction,amount:Number(t.amount),category:t.category,reference:t.reference}));
}
function submit_(token,d){const u=auth_(token),m=rows_('Members').find(x=>x.memberId===u.memberId);if(!['contribution','loan','welfare'].includes(d.action))throw Error('Invalid request type.');const amount=Number(d.amount);if(!Number.isFinite(amount)||amount<=0)throw Error('Enter a valid positive amount.');const key=String(d.id||d.idempotencyKey||uid_()),lock=LockService.getScriptLock();lock.waitLock(20000);try{const old=rows_('SyncInbox').find(x=>x.idempotencyKey===key);if(old){if(old.memberId!==m.memberId||old.payloadHash!==hash_(JSON.stringify(d),'sync'))throw Error('This offline request identifier was already used for a different request.');return JSON.parse(old.result);}const r={requestId:uid_(),memberId:m.memberId,requestType:d.action.toUpperCase(),amount,category:String(d.category||''),purpose:String(d.note||d.purpose||''),status:'PENDING',createdAt:new Date().toISOString(),idempotencyKey:key};add_('Requests',r);const result={requestId:r.requestId,status:'PENDING',message:'Received for review. Official balances are unchanged.'};add_('SyncInbox',{idempotencyKey:key,memberId:m.memberId,payloadHash:hash_(JSON.stringify(d),'sync'),result:JSON.stringify(result),receivedAt:new Date().toISOString()});audit_(u.userId,'REQUEST_SUBMITTED','Request',r.requestId,{},r);return result;}finally{lock.releaseLock();}}

function hasRole_(u,names){const p=profile_(u);return p.roles.some(r=>names.includes(r));}
function requireRole_(u,names){if(!hasRole_(u,names))throw Error('You are not authorised to perform this action.');}
function adminListMembers_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN']);
  return rows_('Members').map(m=>({memberId:m.memberId,staffNo:m.staffNo||'',name:m.fullName,email:m.email,phone:m.phone||'',status:m.status,roles:rolesForMember_(m.memberId)}));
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
    const memberId=uid_(),userId=uid_(),salt=uid_();
    add_('Members',{memberId,staffNo:String(d.staffNo||''),fullName:name,email,phone:String(d.phone||''),status:'ACTIVE',joinedAt:new Date().toISOString()});
    add_('Users',{userId,memberId,email,passwordHash:hash_(password,salt),passwordSalt:salt,status:'ACTIVE'});
    const role=rows_('Roles').find(r=>r.roleName==='MEMBER');
    if(role)add_('UserRoles',{userId,roleId:role.roleId,assignedBy:actor.userId,assignedAt:new Date().toISOString(),active:true});
    audit_(actor.userId,'MEMBER_CREATED','Member',memberId,{}, {name,email});
    return {memberId,userId,message:'Member account created. Share the temporary password securely.'};
  } finally {lock.releaseLock();}
}
function adminAssignRole_(token,d){
  const actor=auth_(token);requireRole_(actor,['SUPER_ADMIN']);
  const member=rows_('Members').find(m=>m.memberId===String(d.memberId||''));
  const role=rows_('Roles').find(r=>r.roleName===String(d.roleName||'').toUpperCase()&&active_(r.active));
  if(!member||!role)throw Error('Member or role was not found.');
  const user=rows_('Users').find(x=>x.memberId===member.memberId);if(!user)throw Error('Member login account not found.');
  const current=rows_('UserRoles').find(x=>x.userId===user.userId&&x.roleId===role.roleId&&active_(x.active));
  if(current)return {message:'This role is already assigned.'};
  add_('UserRoles',{userId:user.userId,roleId:role.roleId,assignedBy:actor.userId,assignedAt:new Date().toISOString(),active:true});
  audit_(actor.userId,'ROLE_ASSIGNED','User',user.userId,{}, {role:role.roleName,memberId:member.memberId});
  return {message:role.roleName+' assigned to '+member.fullName+'.'};
}
function adminRevokeRole_(token,d){
  const actor=auth_(token);requireRole_(actor,['SUPER_ADMIN']);
  const member=rows_('Members').find(m=>m.memberId===String(d.memberId||''));
  const role=rows_('Roles').find(r=>r.roleName===String(d.roleName||'').toUpperCase());
  if(!member||!role)throw Error('Member or role was not found.');
  const user=rows_('Users').find(x=>x.memberId===member.memberId);if(!user)throw Error('Member login account not found.');
  const assignment=rows_('UserRoles').find(x=>x.userId===user.userId&&x.roleId===role.roleId&&active_(x.active));
  if(!assignment)throw Error('That role is not currently assigned.');
  if(role.roleName==='SUPER_ADMIN'&&rows_('UserRoles').filter(x=>x.roleId===role.roleId&&active_(x.active)).length<=1)throw Error('At least one Super Administrator must remain active.');
  const sh=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('COOP_DB_ID')).getSheetByName('UserRoles');
  const data=sh.getDataRange().getValues(),headers=data[0],roleCol=headers.indexOf('roleId'),activeCol=headers.indexOf('active'),userCol=headers.indexOf('userId');
  for(let i=1;i<data.length;i++)if(String(data[i][userCol])===String(user.userId)&&String(data[i][roleCol])===String(role.roleId)&&active_(data[i][activeCol]))sh.getRange(i+1,activeCol+1).setValue(false);
  audit_(actor.userId,'ROLE_REVOKED','User',user.userId,{}, {role:role.roleName,memberId:member.memberId});
  return {message:role.roleName+' revoked from '+member.fullName+'.'};
}
function leaderListRequests_(token){
  const u=auth_(token),roles=profile_(u).roles;
  requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER','SECRETARY','LOAN_COMMITTEE','WELFARE_OFFICER','AUDITOR']);
  let list=rows_('Requests').filter(r=>r.status==='PENDING');
  if(!roles.some(r=>['SUPER_ADMIN','CHAIRMAN','TREASURER','SECRETARY','AUDITOR'].includes(r))){
    const allowed=[];if(roles.includes('LOAN_COMMITTEE'))allowed.push('LOAN');if(roles.includes('WELFARE_OFFICER'))allowed.push('WELFARE');
    list=list.filter(r=>allowed.includes(r.requestType));
  }
  return list.map(r=>({requestId:r.requestId,type:r.requestType,amount:Number(r.amount),purpose:r.purpose,createdAt:r.createdAt,memberName:(rows_('Members').find(m=>m.memberId===r.memberId)||{}).fullName||'Member'}));
}
function recordBankAlert_(token,d){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','BANK_ALERT_OFFICER']);
  const direction=String(d.direction||'').toUpperCase(),amount=Number(d.amount),ref=String(d.bankReference||'').trim();
  if(!['IN','OUT'].includes(direction)||!Number.isFinite(amount)||amount<=0||!ref)throw Error('Enter direction, a valid amount and the bank reference.');
  if(rows_('BankAlerts').some(a=>String(a.bankReference)===ref))throw Error('This bank reference has already been recorded.');
  const id=uid_(),record={alertId:id,direction,amount,bankReference:ref,narration:String(d.narration||''),transactionDate:String(d.transactionDate||new Date().toISOString()),recordedBy:u.userId,evidenceFileId:'',reconciliationStatus:'UNRECONCILED'};
  add_('BankAlerts',record);audit_(u.userId,'BANK_ALERT_RECORDED','BankAlert',id,{},record);
  return {alertId:id,status:'UNRECONCILED',message:'Bank alert recorded for leadership review. It has not credited or debited any ledger.'};
}
function leaderListBankAlerts_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER','SECRETARY','PAYMENT_VERIFIER','BANK_ALERT_OFFICER','AUDITOR']);
  return rows_('BankAlerts').slice(-100).reverse().map(a=>({direction:a.direction,amount:Number(a.amount),bankReference:a.bankReference,narration:a.narration,transactionDate:a.transactionDate,reconciliationStatus:a.reconciliationStatus}));
}
function ledgerSummary_(token){
  const u=auth_(token);requireRole_(u,['SUPER_ADMIN','CHAIRMAN','TREASURER','AUDITOR']);
  return rows_('Ledgers').map(l=>{const posted=rows_('Transactions').filter(t=>t.ledger===l.ledgerName&&t.status==='POSTED');const balance=Number(l.openingBalance||0)+posted.reduce((s,t)=>s+(t.direction==='IN'?1:-1)*Number(t.amount||0),0);return{name:l.ledgerName,balance};});
}
function active_(v){return v===true||String(v).toLowerCase()==='true'||String(v)==='1';}
function rows_(n){const id=PropertiesService.getScriptProperties().getProperty('COOP_DB_ID');if(!id)throw Error('Run setupDatabase() first.');const s=SpreadsheetApp.openById(id).getSheetByName(n);if(!s||s.getLastRow()<2)return[];const a=s.getDataRange().getValues(),h=a.shift();return a.filter(r=>r.some(v=>v!=='')).map(r=>h.reduce((o,k,i)=>(o[k]=r[i],o),{}));}
function add_(n,o){const s=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('COOP_DB_ID')).getSheetByName(n);s.appendRow(T[n].map(k=>o[k]===undefined?'':o[k]));}
function update_(n,k,v,p){const s=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('COOP_DB_ID')).getSheetByName(n),a=s.getDataRange().getValues(),h=a[0],c=h.indexOf(k);for(let i=1;i<a.length;i++)if(String(a[i][c])===String(v)){Object.keys(p).forEach(f=>{const j=h.indexOf(f);if(j>=0)s.getRange(i+1,j+1).setValue(p[f]);});return;}}
function audit_(actor,action,type,id,before,after){add_('AuditLog',{eventId:uid_(),actorId:actor,action,entityType:type,entityId:id,beforeJson:JSON.stringify(before),afterJson:JSON.stringify(after),createdAt:new Date().toISOString()});}
function uid_(){return Utilities.getUuid();}function hash_(v,s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s)+'|'+String(v)).map(b=>(b+256).toString(16).slice(-2)).join('');}