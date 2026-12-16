import {chromium,webkit} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {silenceTestAudio} from './silent-audio.mjs';
const out=process.env.ADIBOU_OUTPUT||'/tmp/goonk-adibou-review';fs.mkdirSync(out,{recursive:true});
const baseline=process.env.ADIBOU_BASELINE==='1',report={baseline,captures:[],errors:[]};
const map=execFileSync('python3',['-c',`import io,json,sys,zipfile
out=io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as src,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dst:
 for name in src.namelist():
  data=src.read(name)
  if name=='header.json':
   header=json.loads(data);header['name']='000 - Adibou animation test';data=json.dumps(header).encode()
  if name=='objects.json':
   objects=json.loads(data)
   town=next(o for o in objects if o.get('instanceName')=='goonkTown')
   town['options']['buildings']={'allOf':['goonk:'+k for k in ['villageHall','fort','tavern','dwellingLvl6','dwellingLvl8','dwellingUpLvl8']]}
   town['options']['army']=[{'type':'goonk:planeswalker','amount':2},{'type':'goonk:elementalist','amount':2}]
   hero=next(o for o in objects if o.get('instanceName')=='goonkHero')
   hero['options']['army']=[{'type':'goonk:planeswalker','amount':1},{'type':'goonk:elementalist','amount':1}]
   hero['options']['secondarySkills']={}
   hero['options']['primarySkills']={'attack':0,'defence':0,'spellpower':0,'knowledge':1}
   guard=next(o for o in objects if o.get('instanceName')=='trainingGuard')
   guard.update({'subtype':'core:pikeman','x':10,'y':11})
   guard['options']['amount']=210
   data=json.dumps(objects).encode()
  dst.writestr(name,data)
sys.stdout.buffer.write(out.getvalue())`]);
const engine=process.env.ADIBOU_BROWSER==='webkit'?webkit:chromium;
const language=process.env.ADIBOU_LANGUAGE||'en';
const adibouNames=['Adibou',language==='fr'?'Adibou royal':'Royal Adibou'];
const browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{})});
let page;
try{
 page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await silenceTestAudio(page);
 await page.addInitScript(selectedLanguage=>localStorage.setItem('heroes-goonk.language',selectedLanguage),language);
 page.on('pageerror',error=>report.errors.push(error.message));
 const wait=(fn,timeout=180000)=>page.waitForFunction(fn,null,{timeout});
 const cmd=(...args)=>page.evaluate(args=>Module._vcmiMobileCommand(...args),[...args,...Array(6-args.length).fill(0)]);
 const stowStartingArtifacts=async()=>{
  if(!(await page.evaluate(()=>goonkMobileState.equipment.some(item=>item.slot<14))))return;
  await page.locator('[data-ui=heroes]').tap();
  await wait(()=>goonkMobileState.mode==='hero'&&goonkMobileState.heroWindow?.slots.length===19);
  const worn=await page.evaluate(()=>goonkMobileState.heroWindow.slots.filter(item=>item.slot<14&&item.name).map(item=>item.slot));
  for(const slot of worn){
   await cmd(62,slot);await wait(()=>Boolean(goonkMobileState.heroWindow?.picked));
   const target=await page.evaluate(()=>goonkMobileState.heroWindow.backpack.find(item=>!item.name&&item.allowed).slot);
   await cmd(62,target);await wait(()=>!goonkMobileState.heroWindow?.picked);
  }
  await cmd(63);await wait(()=>goonkMobileState.mode==='map');
  assert.deepEqual(await page.evaluate(()=>goonkMobileState.equipment.filter(item=>item.slot<14)),[],'The random starting artifact is stowed so it adds no luck');
 };
 await page.goto((process.env.GOONK_TEST_ORIGIN||'http://127.0.0.1:8794')+'/?mobile=1');
 await wait(()=>window.goonkMobileState?.mode==='menu'&&window.goonkSessionRecovery?.phase==='done');
 assert.equal(await page.locator('html').getAttribute('lang'),language);
 console.log('Native engine ready');
 await page.evaluate(bytes=>Module.FS.writeFile('/home/web_user/.local/share/vcmi/Maps/003-Goonks-WoG.vmap',new Uint8Array(bytes)),[...map]);
 await cmd(20,1);
 await wait(
  ()=>goonkMobileState.mode==='lobby'&&goonkMobileState.lobbyReady&&!goonkMobileState.mapsLoading,
 );
 const fixtureName='000 - Adibou animation test';
 const index=await page.evaluate(name=>goonkMobileState.maps.find(map=>map.name===name&&map.path==='MAPS/003-Goonks-WoG')?.index,fixtureName);
 assert(Number.isInteger(index),'The native catalogue contains the Adibou fixture');
 await cmd(24,index);
 await page.waitForFunction(
  name=>goonkMobileState.lobbyReady&&goonkMobileState.selectedMap===name,
  fixtureName,
  {timeout:90000},
 );
 await page.locator('.lobby-footer [data-ui=begin]').tap();
 await wait(()=>goonkMobileState.mode==='map'&&goonkMobileState.heroName);
 await stowStartingArtifacts();
 await cmd(5,0);await wait(()=>goonkMobileState.mode==='town');
 const army=await page.evaluate(baseline=>goonkMobileState.armies.find(a=>a.slots.some(s=>s?.key===(baseline?'goonk:planeswalker':'goonk:adibou'))),baseline);
 assert(army,'Goonk garrison contains both eighth-tier forms');
 for(const [slot,name]of adibouNames.entries()){
  await cmd(41,army.id,slot);await wait(()=>goonkMobileState.mode==='creature');
  if(!baseline)assert.equal(await page.evaluate(()=>goonkMobileState.creatureUnit.name),name);
  if(!baseline)assert.equal(await page.locator('.recruit-choices').count(),0);
  for(const [width,height]of[[390,844],[844,390]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(600);
   const file=`${baseline?'before':'after'}-${slot}-${width}.png`;await page.screenshot({path:path.join(out,file)});report.captures.push(file);
  }
  const hashes=await page.evaluate(async()=>{
   const canvases=[...document.querySelectorAll('.creature-stage canvas')];
   const hashes=new Set();
   for(let i=0;i<20;i++){
    await new Promise(resolve=>setTimeout(resolve,100));
    let hash=2166136261;
    for(const canvas of canvases){const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;for(let j=0;j<pixels.length;j+=4)hash=Math.imul(hash^pixels[j]^pixels[j+1]<<8^pixels[j+2]<<16^pixels[j+3]<<24,16777619);}
    hashes.add(hash);
   }
   return {surfaces:canvases.length,distinct:hashes.size};
  });
  assert(hashes.surfaces>0&&hashes.distinct>=4,'Real native creature preview animates: '+JSON.stringify(hashes));
  report[name]=hashes;
  await cmd(43);await wait(()=>goonkMobileState.mode==='town');
 }
 await cmd(54);await wait(()=>goonkMobileState.mode==='fort'&&goonkMobileState.fortFamilies?.length===8);
 if(!baseline)assert.equal(await page.locator('.recruit-choices,.hall-stock').count(),0);
 const family=await page.evaluate(()=>goonkMobileState.fortFamilies[7]);assert.equal(family.variants.length,2);
 if(!baseline)assert.deepEqual(family.variants.map(unit=>unit.name),adibouNames);
 for(const unit of family.variants){await page.locator(`[data-family-select="${unit.id}"]`).tap();await page.waitForFunction(id=>goonkMobileState.fortSelectedId===id,unit.id);}
 await page.waitForTimeout(800);
 await page.screenshot({path:path.join(out,(baseline?'before':'after')+'-hall.png')});
 console.log('Native animated details and hall selection verified');
 if(!baseline&&!process.env.ADIBOU_SKIP_BATTLE){
  await cmd(43);await wait(()=>goonkMobileState.mode==='town');
  console.log('Native hall closed');
  await cmd(0);await wait(()=>goonkMobileState.mode==='map');await cmd(6);await page.waitForTimeout(300);
  await page.evaluate(()=>{const v=goonkMobileState.mapOverview.view;Module._vcmiMobilePointer(v.x+v.w/2+32,v.y+v.h/2,1);});
  await wait(()=>goonkMobileState.hasPath);await cmd(2);await wait(()=>goonkMobileState.mode==='battle');
  console.log('Native encounter reached');
  await cmd(15);
  await wait(()=>goonkMobileState.canAct||goonkMobileState.canEndTactics);
  if(await page.evaluate(()=>goonkMobileState.canEndTactics))await cmd(35);
  await wait(()=>goonkMobileState.canAct&&goonkMobileState.activeUnit?.key==='goonk:adibouRoyal');
  const target=await page.evaluate(()=>goonkMobileState.battleUnits.find(u=>u.enemy&&u.canMeleeAt));
  assert(target,'Royal Adibou can reach the adjacent encounter with a physical attack');
  const actor=await page.evaluate(()=>goonkMobileState.battleUnits.find(u=>u.key==='goonk:adibouRoyal'));
  assert.equal(actor.luck,0);assert.equal(target.magicResistance,0);
  const physicalCeiling=Math.ceil(actor.count*actor.damageMax*(1+Math.min(60,Math.max(0,actor.attack-target.defense))*.05));
  await page.evaluate(target=>{
   const hp=u=>(u.count-1)*u.maximumHealth+u.currentHealth;
   window.adibouDamageSteps=[hp(target)];
   window.addEventListener('goonk-state',event=>{
    const u=event.detail.battleUnits?.find(u=>u.stackId===target.stackId);
    if(u&&hp(u)!==adibouDamageSteps.at(-1))adibouDamageSteps.push(hp(u));
   });
  },target);
  await cmd(14,4,target.occupied[0]);
  await wait(()=>window.adibouDamageSteps?.length>=2,30000);
  await page.waitForTimeout(1800);
  const damageSteps=await page.evaluate(()=>adibouDamageSteps);
  const damage=damageSteps[0]-damageSteps.at(-1);
  assert(damage>physicalCeiling,'The Royal Hoot adds magical damage beyond the maximum possible physical nose strike');
  report.royalAttack={damageSteps,damage,physicalCeiling};
  await page.screenshot({path:path.join(out,'after-royal-hoot-battle.png')});
 }
 assert.deepEqual(report.errors,[]);
 console.log('PASS both eighth-tier forms load and animate in the native engine, with recruitment selection and two orientations.');
}catch(error){report.failure=error.message;report.state=await page.evaluate(()=>window.goonkMobileState);await page.screenshot({path:path.join(out,'failure.png')});throw error;}
finally{fs.writeFileSync(path.join(out,(baseline?'before':'after')+'-report.json'),JSON.stringify(report,null,2));await browser.close();}
