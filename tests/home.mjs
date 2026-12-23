import { chromium } from 'playwright';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const errs=[];
for(const [n,o] of [['d',{viewport:{width:1366,height:768}}],['m',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){const p=await(await b.newContext(o)).newPage();p.on('pageerror',e=>errs.push(n+e.message));p.on('console',m=>m.type()==='error'&&!/supabase|ERR_|WebSocket|Failed to load/.test(m.text())&&errs.push(m.text().slice(0,200)));
await p.goto('http://localhost:3000/');await p.waitForTimeout(5500);await p.screenshot({path:`s/h${n}0.jpg`,type:'jpeg'});
const s=['.tale3d:nth-of-type(2)','.tale3d:nth-of-type(3)','.h-games','.h-hang','.h-photo','.h-book','.h-end'];
for(const [i,q] of s.entries()){await p.evaluate(q=>{const e=document.querySelector(q);window.scrollTo({top:e.getBoundingClientRect().top+scrollY,behavior:'instant'})},q);await p.waitForTimeout(3300);await p.screenshot({path:`s/h${n}${i+1}.jpg`,type:'jpeg'});}
console.log(n,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));}
console.log(errs);await b.close();
