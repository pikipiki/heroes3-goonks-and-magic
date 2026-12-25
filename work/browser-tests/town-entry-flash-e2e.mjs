import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import{chromium,webkit}from'playwright-core';import assert from'node:assert/strict';import fs from'node:fs';
for(const kind of ['chromium','webkit']){const b=await(kind==='webkit'?webkit.launch({executablePath:process.env.WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}));try{const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
const firstFrame=Promise.withResolvers();
await p.route('**/town-flash-first-frame',async route=>{
 firstFrame.resolve();
 await route.fulfill({status:204});
});
await p.route('**/web/**',async route=>{
 const requested=new URL(route.request().url()).pathname.split('/web/')[1];
 const file=findBrowserModuleFile(process.cwd(),'web/'+requested);
 if(!fs.existsSync(file))return route.abort();
 if(/portrait.*webp/.test(file))await firstFrame.promise;
 await route.fulfill({path:file});
});
await p.route('**/town-flash-test',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><div id="root" style="width:390px;height:650px"><div class="mobile-play"><canvas id="scene" width="390" height="650"></canvas></div></div><script type="module">import{createTownPortrait}from'/web/town-portrait.mjs';const root=document.querySelector('#root'),scene=document.querySelector('#scene'),ctx=scene.getContext('2d');window.state={mode:'town',turn:true,townFaction:'goonk:goonk',buildings:[]};window.fallbacks=0;window.town=createTownPortrait({root,scene,asset:()=>null,command(){},getState:()=>state});window.paint=()=>{const consumed=town.paint(ctx,390,650,state,true);if(!consumed)fallbacks++;return consumed};window.firstPaint=paint();void fetch('/town-flash-first-frame');</script>`}));
await (await import('./silent-audio.mjs')).silenceTestAudio(p);await p.goto('http://127.0.0.1:8783/town-flash-test',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof firstPaint==='boolean');assert(await p.evaluate(()=>firstPaint),'Portrait consumes the first frame while its background loads');assert.equal(await p.evaluate(()=>fallbacks),0);await p.waitForTimeout(800);assert(await p.evaluate(()=>paint()));assert.equal(await p.evaluate(()=>fallbacks),0);assert.equal(await p.locator('#root').getAttribute('data-town-layout'),'portrait');assert(await p.locator('#scene').evaluate(c=>c.getContext('2d').getImageData(10,10,1,1).data[3]===255));assert.deepEqual(errors,[]);console.log('PASS',kind,'cold portrait entry never falls back to the landscape town');}finally{await b.close();}}
