// Browser integration checks with a controlled native framebuffer and state snapshots.
import {chromium,webkit} from 'playwright-core';
import assert from 'node:assert/strict';import fs from'node:fs';import path from'node:path';
const report=[];
for(const kind of ['chromium','webkit']){
 const browser=await (kind==='chromium'?chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}):webkit.launch({headless:true,...(process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{})}));
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/web/**',async r=>{const file=path.resolve('web',new URL(r.request().url()).pathname.split('/web/')[1]);if(!fs.existsSync(file))return r.abort();await r.fulfill({path:file});});
 await page.route('**/combat-check?mobile=1',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css"><link rel="stylesheet" href="/web/mobile-upgrade.css"><output aria-label="Commands"></output><canvas id="canvas" width="800" height="600"></canvas><script>window.calls=[];const record=(...a)=>{calls.push(a);document.querySelector("output").textContent="#"+calls.length+" "+JSON.stringify(a);};window.Module={_vcmiMobileEnable(){},_vcmiMobileCommand:record,_vcmiMobilePointer:record};const c=document.querySelector('canvas').getContext('2d');c.fillStyle='#777744';c.fillRect(0,0,800,600);c.fillStyle='rgb(200,20,20)';c.fillRect(0,0,800,30);c.fillStyle='rgb(20,20,200)';c.fillRect(0,525,800,30);</script><script type="module" src="/web/mobile.mjs"></script>`}));
 await (await import('./silent-audio.mjs')).silenceTestAudio(page);await page.goto((process.env.GOONK_TEST_ORIGIN||'http://127.0.0.1:8776')+'/combat-check?mobile=1');await page.waitForSelector('#mobile-app');
 const update=patch=>page.evaluate(patch=>window.dispatchEvent(new CustomEvent('goonk-state',{detail:{...(window.goonkMobileState||{}),...patch}})),patch);
 await update({mode:'battle',round:1,canAct:true,canRetreat:true,canAutoCombat:true,canUseMagic:true,activeStack:1,activeUnit:{id:98,name:'Gnoll',count:12},battleUnits:[{stackId:1,id:98,name:'Gnoll',count:12,x:102,y:112,occupied:[18],enemy:false},{stackId:2,id:99,name:'Enemy',count:7,x:718,y:196,occupied:[66],enemy:true}],battleCells:[{hex:19,x:146,y:112,reachable:true}]});
 const root=page.locator('#mobile-app'),toggle=page.locator('[data-ui=battle-view]');
 const nav=page.getByRole('navigation',{name:'Game actions'}),team=page.getByRole('group',{name:'Army controls'}),strategic=page.getByRole('region',{name:'Strategic battle view'});
 const cancelSpell=nav.getByRole('button',{name:'Cancel spell'}),autoCombat=team.getByRole('button',{name:'Start auto combat'});
 let sent=0;
 const expectCommand=async(command,action)=>{await action();sent+=1;await page.getByText('#'+sent+' '+JSON.stringify(command),{exact:true}).waitFor();};
 const expectView=async(camera,layout)=>{await strategic.waitFor({state:layout==='dual'?'visible':'hidden'});assert.equal(await root.getAttribute('data-battle-camera'),camera);assert.equal(await root.getAttribute('data-battle-layout'),layout);};
 const openMenu=async(scope,item)=>{await scope.getByRole('button',{name:'More actions'}).tap();const option=page.getByRole('menuitem',{name:item});await option.waitFor();return option;};
 const startTargeting=async()=>{await update({spellTargeting:true,canAct:false,canAutoCombat:false,heroHasSpellbook:true,heroCanCast:true,battleCells:[{hex:66,x:718,y:196,spellTarget:true},{hex:18,x:102,y:112,spellTarget:false}]});await cancelSpell.waitFor();};
 const endTargeting=()=>update({spellTargeting:false,canAct:true,canAutoCombat:true});
 const ready=()=>nav.getByRole('button',{name:'Move'}).waitFor();
 await expectCommand([15,0,0,0,0,0],()=>toggle.waitFor());
 for(const [width,height]of [[390,844],[844,390],[320,568],[390,844]]){
  const portrait=width<height,layout=portrait?'dual':'native';
  await page.setViewportSize({width,height});await expectView('whole',layout);
  for(const [name,button]of [['view',toggle],['auto',autoCombat],['team actions',team.getByRole('button',{name:'More actions'})]]){const box=await button.boundingBox();assert(box.width>=44&&box.height>=44&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,name+' accessible');await button.tap({trial:true});}
  const action=nav.getByRole('button').first(),anchor=await action.boundingBox();assert(anchor.height>=48);
  for(const [patch,label]of [[{tacticsMode:true,round:0,canEndTactics:true},'✓ Place'],[{tacticsMode:false,round:1,canEndTactics:false,spellTargeting:true},'Cancel spell'],[{spellTargeting:false,canAct:false},'Move'],[{canAct:true},'Move']]){await update(patch);await nav.getByRole('button',{name:label}).waitFor();const box=await action.boundingBox();for(const key of ['x','y','width','height'])assert(Math.abs(box[key]-anchor[key])<1,'Action area stays fixed across phases: '+key);}
  if(!portrait){
  const pixels=await page.evaluate(async()=>{const {fitNativeBattle}=await import('/web/battle-scene.mjs'),s=document.querySelector('#mobile-scene'),l=fitNativeBattle(s.clientWidth,s.clientHeight,null,'whole'),c=s.getContext('2d'),d=s.width/s.clientWidth;return [10,545].map(y=>[...c.getImageData(Math.floor((l.dx+400*l.scale)*d),Math.floor((l.dy+y*l.scale)*d),1,1).data].slice(0,3));});assert.deepEqual(pixels,[[200,20,20],[20,20,200]]);
  }
  if(portrait){await expectCommand([95,1,0],()=>toggle.tap());await expectView('whole','native');await expectCommand([95,0,0],()=>toggle.tap());}
  else{await toggle.tap();await expectView('close','native');await toggle.tap();}
  await expectView('whole',layout);
 }
 await page.setViewportSize({width:844,height:390});await expectView('whole','native');await page.setViewportSize({width:390,height:844});await expectView('whole','dual');
 await expectCommand([38,0,0,0,0,0],async()=>(await openMenu(team,'Retreat')).tap());
 await update({tacticsMode:true,round:0,canEndTactics:true,canRetreat:false});const retreat=await openMenu(team,'Retreat');assert(await retreat.isDisabled());await page.keyboard.press('Escape');await retreat.waitFor({state:'hidden'});
 await expectCommand([35,0,0,0,0,0],()=>nav.getByRole('button',{name:'⚔ Fight'}).tap());
 await update({tacticsMode:false,round:1,canEndTactics:false,canRetreat:true});await startTargeting();assert(await cancelSpell.isEnabled());assert(await autoCombat.isEnabled());
 await expectCommand([14,2,0,0,0,0],()=>cancelSpell.tap());await endTargeting();await ready();
 await startTargeting();await expectCommand([718,196,0],async()=>(await openMenu(nav,'Targets')).tap());
 await expectCommand([14,3,66,0,0,0],()=>nav.getByRole('button',{name:'Cast · 2. Enemy × 7 ◇ Spell · Enemy',exact:true}).tap());await endTargeting();await ready();
 await startTargeting();await expectCommand([14,2,0,0,0,0],async()=>(await openMenu(nav,'Wait')).tap());await expectCommand([12,1,1,0,0,0],endTargeting);
 await startTargeting();await expectCommand([14,2,0,0,0,0],()=>autoCombat.tap());await startTargeting();await expectCommand([44,1,0,0,0,0],endTargeting);
 await update({autoCombat:true});await team.getByRole('button',{name:'Stop auto combat'}).waitFor();await update({autoCombat:false});await autoCombat.waitFor();
 await update({mode:'map'});await toggle.waitFor({state:'hidden'});await expectCommand([15,0,0,0,0,0],()=>update({mode:'battle',round:1,tacticsMode:false,canEndTactics:false}));await expectView('whole','dual');await expectCommand([95,1,0],()=>toggle.tap());
 assert.deepEqual(errors,[]);report.push({kind,rotations:6,wholeFrame:true,viewToggle:true,teamControls:true,tactics:true,commands:sent,errors});await context.close();await browser.close();
}
console.log(JSON.stringify(report));
