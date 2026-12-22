import{chromium,webkit}from'playwright-core';import assert from'node:assert/strict';import fs from'node:fs';import path from'node:path';
for(const kind of ['chromium','webkit'].filter(k=>!process.env.UI_ENGINE||process.env.UI_ENGINE===k))for(const language of ['en','fr'].filter(l=>!process.env.UI_LANGUAGE||process.env.UI_LANGUAGE===l)){
 const browser=await(kind==='webkit'?webkit:chromium).launch({headless:true});const p=await browser.newPage({viewport:{width:430,height:873},hasTouch:true});try{
 await p.route('**/web/**',r=>r.fulfill({path:path.resolve('web',new URL(r.request().url()).pathname.split('/web/')[1])}));
 await p.route('**/army-test*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html class=goonk-mobile><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=/web/mobile.css><link rel=stylesheet href=/web/h3-theme.css><link rel=stylesheet href=/web/mobile-upgrade.css><link rel=stylesheet href=/web/progression.css><link rel=stylesheet href=/web/mobile-review.css><link rel=stylesheet href=/web/mobile-refinement.css><link rel=stylesheet href=/web/mobile-followup.css><link rel=stylesheet href=/web/mobile-compact.css><div id=mobile-app data-mode=town data-sheet=army style="position:fixed;inset:0;container-type:size;container-name:goonk-viewport"><main class=mobile-sheet><header class=sheet-head><h2>Organize armies</h2></header><div class=sheet-body></div></main></div><script type=module>
 import{renderArmyPanel}from'/web/army-panel.mjs';import{createArmyUpgrades}from'/web/army-upgrades.mjs';import{setLanguage}from'/web/i18n.mjs';const root=document.querySelector('#mobile-app');window.calls=[];window.ui=createArmyUpgrades({root,command:(...a)=>calls.push(a)});window.state={mode:'town',turn:true,resources:[0,0,0,0,0,0,9999999]};ui.update(state);renderArmyPanel({body:document.querySelector('.sheet-body'),armies:[{id:1,name:'Garrison',slots:[{id:1,name:'Base',count:5}]},{id:2,name:'Hero',slots:[{id:1,name:'Base',count:5}]}],showVisitorPlaceholder:true,onBack:()=>{},onTransferAll:()=>{},onUpgradeAll:id=>ui.show(id)});const params=new URLSearchParams(location.search);if(params.get('reason')){setLanguage(params.get('language'));window.state.armyUpgradeQuote={armyId:1,hash:60,status:'ready',units:[],cost:[],unavailableReason:params.get('reason')};ui.show(1);ui.update(window.state);}window.ready=true;</script>`}));
 p.on('pageerror',e=>console.error('PAGE',e.message));p.on('crash',()=>console.error('RENDERER CRASH'));
 await p.addInitScript(language=>localStorage.setItem('heroes-goonk.language',language),language);await p.goto('http://127.0.0.1:8782/army-test');await p.waitForFunction(()=>window.ready);
 assert.equal(await p.locator('.army-grid').first().locator('.army-upgrade-all').count(),1);assert.equal(await p.locator('.army-grid').nth(1).locator('.army-upgrade-all').count(),1);
 for(const size of [{width:360,height:659},{width:716,height:279},{width:430,height:873}]){
  await p.setViewportSize(size);
  for(const regionName of [language==='fr'?'Garnison':'Garrison','Hero']){
   const region=p.getByRole('region',{name:regionName}),box=await region.boundingBox(),slots=[];
   for(let index=1;index<=7;index++)slots.push(await region.getByRole('button',{name:new RegExp(`^${regionName}, (slot|emplacement) ${index} :`)}).boundingBox());
   const upgrade=await region.getByRole('button',{name:language==='fr'?'Tout améliorer':'Upgrade all'}).boundingBox();
   const last=slots.at(-1),message=JSON.stringify({size,regionName,box,slots,upgrade});
   assert(slots.every(slot=>slot.y>=box.y-1&&slot.y+slot.height<=box.y+box.height+1),message);
   for(const key of ['y','width','height'])assert(Math.abs(upgrade[key]-last[key])<=1,key+' '+message);
   assert(upgrade.x>=last.x+last.width,message);
  }
  await p.screenshot({path:`/tmp/army-button-255-${kind}-${language}-${size.width}.png`});
 }
 await p.setViewportSize({width:430,height:873});
 await p.locator('.army-upgrade-all').first().click();assert.deepEqual(await p.evaluate(()=>calls),[[121,1]]);assert(await p.locator('[data-army-upgrade-confirm]').isDisabled());
 await p.evaluate(()=>{state.armyUpgradeQuote={armyId:1,hash:51,status:'ready',units:[{fromName:'Base',name:'Final',count:5}],cost:[0,0,0,0,0,0,300]};ui.update(state);});
 assert.equal((await p.locator('.army-upgrade-unit').innerText()).trim(),'Base × 5\n→ Final × 5');await p.locator('[data-army-upgrade-cancel]').click();assert.deepEqual(await p.evaluate(()=>calls),[[121,1]],'Cancel spends nothing');assert(!await p.locator('.mobile-sheet').evaluate(n=>n.inert));
 await p.locator('.army-upgrade-all').first().click();await p.evaluate(()=>ui.update(state));await p.locator('[data-army-upgrade-confirm]').click();assert.deepEqual((await p.evaluate(()=>calls)).at(-1),[122,1,51]);
 await p.evaluate(()=>{state.armyUpgradeQuote={...state.armyUpgradeQuote,hash:52,status:'changed',cost:[0,0,0,0,0,0,400]};ui.update(state);});assert(await p.locator('.army-upgrades-page [role=status]').innerText().then(t=>/changed|changé/.test(t)));assert(!await p.locator('[data-army-upgrade-confirm]').isDisabled());
 for(const size of [{width:360,height:640},{width:716,height:335},{width:430,height:873}]){await p.setViewportSize(size);await p.waitForTimeout(100);await p.screenshot({path:`/tmp/goonk242-upgrade-${kind}-${size.width}.png`});for(const selector of ['[data-army-upgrade-confirm]','[data-army-upgrade-cancel]']){const r=await p.locator(selector).boundingBox();assert(r.x>=0&&r.y>=0&&r.x+r.width<=size.width+1&&r.y+r.height<=size.height+1,selector+JSON.stringify(r));}}
 await p.evaluate(()=>{state.resources[6]=399;ui.update(state);});assert(await p.locator('[data-army-upgrade-confirm]').isDisabled());await p.locator('[data-army-upgrade-cancel]').click();
 for(const language of ['en','fr'])for(const reason of ['noTown','wrongTown','requiredBuilding','noEvolution']){
  await p.goto(new URL('?language='+language+'&reason='+reason,p.url()).href);
  const closeName=language==='fr'?'Fermer':'Close';
  await p.getByRole('button',{name:closeName}).waitFor();
  const text=await p.getByRole('dialog').getByRole('status').innerText();
  assert.match(text,language==='fr'?/château|évolution/:/town|evolution/);
  assert.equal(await p.getByRole('button',{name:/Confirm upgrades|Confirmer les améliorations/}).count(),0);
  const close=p.getByRole('button',{name:closeName});
  for(const size of [{width:360,height:659},{width:716,height:279}]){await p.setViewportSize(size);const r=await close.boundingBox();assert(r.x>=0&&r.y>=0&&r.x+r.width<=size.width+1&&r.y+r.height<=size.height+1,'Error Return stays visible');}
  await close.click();
 }
 console.log('PASS',kind,language,'bulk controls, cancellation, stale quote, affordability and portrait/landscape');
 }finally{await browser.close();}
}
