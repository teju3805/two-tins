import { chromium } from 'playwright';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const U='http://localhost:3000',errs=[],ok=(n,v)=>console.log(v?'ok  ':'FAIL',n);const mk=async n=>{const c=await b.newContext({viewport:{width:1100,height:820}});const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>errs.push(n+' '+e.message));return p};
const A=await mk('A'),B=await mk('B'),C=await mk('C');const st=p=>p.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('tt:host:'))))),here=p=>p.locator('.shelf li:not(.gone)').count();
await A.goto(U+'/play');await A.getByLabel('Your name').fill('Asha');await A.getByRole('button',{name:'Make a room'}).click();await A.getByText('Now get the others').waitFor();const link=A.url();
for(const [p,n] of [[B,'Ravi'],[C,'Zoya']]){await p.goto(link);await p.getByLabel('Your name').fill(n);await p.getByRole('button',{name:'Join the room'}).click();await p.getByText('What are we doing').waitFor()}
await B.getByRole('tab',{name:'Know your people'}).click();await B.locator('.cards').getByRole('button',{name:/Would You/}).click();await B.getByRole('button',{name:/^Start( now)?$/}).click();for(const p of [A,B,C])await p.locator('.opts button').first().click();await B.getByRole('button',{name:'Next'}).waitFor();
let t=Date.now();await A.close();await B.getByRole('button',{name:'Next'}).click();await C.locator('.opts button:enabled').first().waitFor({timeout:30000});ok('game went on without the owner after '+((Date.now()-t)/1000).toFixed(1)+'s',true);
await B.locator('.opts button').first().click();await C.locator('.opts button').nth(1).click();await C.getByText('50%').first().waitFor();ok('two left can finish a round',true);
const D=await A.context().newPage();D.setDefaultTimeout(20000);D.on('pageerror',e=>errs.push('D '+e.message));await D.goto(link);await D.getByRole('button',{name:'Join the room'}).click();await D.locator('.game').waitFor();await D.waitForTimeout(4000);ok('owner returns as a player, 3 here '+[await here(B),await here(C),await here(D)],(await here(B))===3&&(await here(D))===3);ok('still 3 people, no copies',(await st(D)).p.length===3);
// hard drop: no goodbye
const host=(await st(D)).host,nm=(await st(D)).p.find(p=>p.id===host).name;const H=nm==='Ravi'?B:nm==='Zoya'?C:D,rest=[B,C,D].filter(x=>x!==H);console.log('now run by',nm);await H.context().setOffline(true);t=Date.now();await H.close({runBeforeUnload:false});
await rest[0].getByRole('button',{name:'End game'}).click();await rest[1].getByText('What are we doing').waitFor({timeout:40000});ok('second hand-over '+((Date.now()-t)/1000).toFixed(1)+'s',true);
// everyone leaves, one comes back alone
const R=rest[0],keep=(await st(R)).name;await rest[1].close();await R.reload();await R.locator('.stage h1,.stage h2').first().waitFor();await R.waitForTimeout(6000);ok('last person can reopen it: '+keep,(await R.locator('.bar b').innerText())===keep);
console.log('errs',errs);await b.close();
