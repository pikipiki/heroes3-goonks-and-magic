import {chromium} from 'playwright-core';import filesystem from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {silenceTestAudio} from './silent-audio.mjs';
import {testTentResurrection,testWarMachineSkills} from './wog-war-machine-skills-cases.mjs';
const out=process.env.REVIEW_OUTPUT||'/tmp/goonk-machine-specialists-native';filesystem.mkdirSync(out,{recursive:true});const origin=process.env.GOONK_TEST_ORIGIN||'http://127.0.0.1:8794';const browser=await chromium.launch({headless:true});let activePage;const errors=[],report={};
const wait=(predicate,argumentsList,timeout=60000)=>activePage.waitForFunction(predicate,argumentsList,{timeout:timeout}),cmd=(...argumentsList)=>activePage.evaluate(argumentsList=>Module._vcmiMobileCommand(...argumentsList),[...argumentsList,...Array(6-argumentsList.length).fill(0)]),state=()=>activePage.evaluate(()=>goonkMobileState);
const fixture=options=>execFileSync('python3',['-c',`import zipfile,json,io,sys,importlib.util
opts=json.loads(sys.argv[1]);z=zipfile.ZipFile('maps/000-Goonk.vmap');entries={n:z.read(n) for n in z.namelist()};objects=json.loads(entries['objects.json']);objects=[o for o in objects if o['instanceName'] in ['goonkTown','goonkHero','enemyTown']]
for o in objects:
 if o['instanceName']=='goonkHero':o['options'].update({'type':opts.get('hero','core:christian'),'experience':opts.get('experience',0),'primarySkills':{'attack':opts.get('attack',0),'defence':opts.get('defence',0),'spellpower':opts.get('power',1),'knowledge':20},'secondarySkills':opts.get('skills',{'core:wisdom':'expert'}),'spellBook':['preset'],'artifacts':dict({'spellbook':'core:spellBook'},**opts['artifacts']),'army':opts.get('army',[{'type':'core:blackDragon','amount':1},{'type':'goonk:bubu','amount':10}])})
if opts.get('battle'):objects.append({'type':'core:monster','subtype':opts.get('enemy','core:ancientBehemoth'),'instanceName':'artifactGuard','x':10,'y':11,'l':0,'template':{'animation':'AVWbhmX0.def','mask':['A'],'visitableFrom':['+++','+-+','+++']},'options':{'amount':opts.get('enemyAmount',100),'character':'savage','neverFlees':True}})
entries['objects.json']=json.dumps(objects).encode();h=json.loads(entries['header.json']);h['name']='000 - Artifact validation';entries['header.json']=json.dumps(h).encode()
for n in ['english.json','french.json']:
 t=json.loads(entries[n]);t['mapName']='000 - Artifact validation';entries[n]=json.dumps(t).encode()
spec=importlib.util.spec_from_file_location('n','scripts/normalize-map-instances.py');n=importlib.util.module_from_spec(spec);spec.loader.exec_module(n);entries=n.normalize(entries);out=io.BytesIO()
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
 for name,data in entries.items():z.writestr(name,data)
sys.stdout.buffer.write(out.getvalue())`,JSON.stringify(options)]);
async function boot(options){activePage=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,bypassCSP:true});await silenceTestAudio(activePage);activePage.on('pageerror',error=>errors.push(error.message));activePage.on('console',message=>filesystem.appendFileSync(path.join(out,'console.log'),message.type()+': '+message.text()+'\n'));await activePage.addInitScript(()=>sessionStorage.setItem('heroes-goonk.storage-failed','true'));await activePage.goto(origin+'/game.html?mobile=1');await wait(()=>window.goonkMobileState?.mode==='menu'&&window.goonkSessionRecovery?.phase==='done',null,240000);await activePage.evaluate(bytes=>Module.FS.writeFile('/home/web_user/.local/share/vcmi/Maps/001-Goonks.vmap',new Uint8Array(bytes)),[...fixture(options)]);await cmd(20,1);await wait(()=>goonkMobileState.mode==='lobby'&&goonkMobileState.lobbyReady);await cmd(21);await wait(()=>goonkMobileState.selectedMap==='000 - Artifact validation');
 for(const [index,value] of options.choices??[]){
  await cmd(109,index,value);
  await wait(([index,value])=>goonkMobileState.wogOptions?.[index]===value,[index,value]);
 }
 await cmd(22);await wait(()=>goonkMobileState.mode==='map'&&goonkMobileState.turn);}
async function sheet(){await activePage.locator('[data-ui=heroes]').tap();await wait(()=>goonkMobileState.mode==='hero'&&goonkMobileState.heroWindow);return state();}
async function combat(){await cmd(6);await activePage.waitForTimeout(150);const targetPoint=await activePage.evaluate(()=>{const viewport=goonkMobileState.mapOverview.view;return{x:viewport.x+viewport.w/2+64,y:viewport.y+viewport.h/2};});await activePage.evaluate(targetPoint=>Module._vcmiMobilePointer(targetPoint.x,targetPoint.y,1),targetPoint);await wait(()=>goonkMobileState.hasPath);await cmd(2);await wait(()=>goonkMobileState.mode==='battle');await cmd(15);await wait(()=>goonkMobileState.canUseMagic&&goonkMobileState.battleUnits?.length);return state();}
async function resolveBattle(started=false){for(let attempt=0;attempt<360;attempt++){const snapshot=await state();if(snapshot.mode==='map'&&!snapshot.hasPath){if(started)return snapshot;}else if(snapshot.mode==='battle'){started=true;if(!snapshot.autoCombat&&snapshot.canAutoCombat)await cmd(44,1);}else if(snapshot.mode==='dialog'||snapshot.mode==='battle-result')await cmd(1);await activePage.waitForTimeout(150);}throw Error('Battle did not finish');}
async function resolveWithReport(){
 await wait(()=>goonkMobileState.canAutoCombat);
 await cmd(44,1);
 await wait(()=>goonkMobileState.autoCombat||goonkMobileState.dialogKind==='battle-result');
 await wait(()=>goonkMobileState.dialogKind==='battle-result',null,120000);
 const result=(await state()).battleResult;
 await cmd(1);
 const after=await resolveBattle(true);
 return {after,result};
}
async function shootFieldCatapult(){
 await wait(()=>goonkMobileState.canAct&&goonkMobileState.activeUnit?.key==='core:catapult');
 const target=(await state()).battleUnits.find(unit=>unit.enemy&&unit.canShootAt);
 assert(target,'A field catapult can target a creature');
 await cmd(14,4,target.occupied[0]);
 await wait(({stackId,count,currentHealth})=>{
  const updated=goonkMobileState.battleUnits?.find(unit=>unit.stackId===stackId);
  return goonkMobileState.mode==='battle'&&(!updated||updated.count<count||updated.currentHealth<currentHealth);
 },target);
}
try{
 if(process.env.WAR_MACHINE_TENT==='1'){
  await testTentResurrection({boot,combat,resolve:resolveWithReport,page:()=>activePage,close:async()=>{await activePage.close();activePage=null;}});
  assert.deepEqual(errors,[]);
 }else if(process.env.WAR_MACHINE_SKILLS==='1'){
  const scenarios=await testWarMachineSkills({boot,combat,shootFieldCatapult,resolve:resolveWithReport,close:async()=>{await activePage.close();activePage=null;}});
  assert.deepEqual(errors,[]);
  filesystem.writeFileSync(path.join(out,'skills-result.json'),JSON.stringify(scenarios,null,2));
 }else{
 const artifacts={mach1:'core:ballista',mach2:'core:ammoCart',mach3:'core:firstAidTent'};
 const results=[];
 for(const hero of ['core:edric','core:gurnisson']){
  await boot({hero,experience:100000,artifacts,battle:true,enemyAmount:process.env.MACHINE_ACTIONS==='1'?6:20,army:[{type:'core:blackDragon',amount:10},{type:'goonk:bubu',amount:10}]});
  const before=await sheet();const level=before.heroWindow.level;
  await activePage.locator('[data-hero-close]').tap();
  if(process.env.MACHINE_ACTIONS==='1')await activePage.evaluate(()=>{window.machineActionFrames=[];addEventListener('goonk-state',({detail:snapshot})=>{if(snapshot?.mode!=='battle'||machineActionFrames.length>=3000)return;machineActionFrames.push({round:snapshot.round,active:snapshot.activeStack,units:(snapshot.battleUnits||[]).filter(unit=>!unit.enemy).map(unit=>({key:unit.key,id:unit.stackId,count:unit.count,hp:unit.currentHealth,max:unit.maximumHealth,shots:unit.remainingShots}))});});});
  const battle=await combat();
  const machines=battle.battleUnits.filter(unit=>!unit.enemy&&['core:ballista','core:ammoCart','core:firstAidTent'].includes(unit.key));
  assert.equal(machines.length,3);
  const entry={hero,level,units:machines,control:battle.battleUnits.find(unit=>!unit.enemy&&unit.key==='goonk:bubu')};results.push(entry);
  if(process.env.MACHINE_ACTIONS==='1'){
   await cmd(44,1);const after=await resolveBattle(true),frames=await activePage.evaluate(()=>machineActionFrames);assert.equal(after.heroId,before.heroId,'Native autocombat ends with the original hero');
   filesystem.writeFileSync(path.join(out,hero.split(':').at(-1)+'-action-frames.json'),JSON.stringify(frames,null,2));const log=await activePage.evaluate(()=>{try{return Module.FS.readFile('/home/web_user/.cache/vcmi/VCMI_Client_log.txt',{encoding:'utf8'}).slice(-100000);}catch{return '';}});filesystem.writeFileSync(path.join(out,hero.split(':').at(-1)+'-native-actions.log'),log);
   // Autocombat intentionally hides activeStack; the Ammo Cart can keep shots
   // unchanged. The native server trace still records SHOOT9 and STACK_HEAL13.
   const ballista=machines.find(unit=>unit.key==='core:ballista'),tent=machines.find(unit=>unit.key==='core:firstAidTent');assert(log.includes("stackNumber '"+ballista.stackId+"', actionType '9'"),'Native server executes the ballista shot');assert(log.includes("stackNumber '"+tent.stackId+"', actionType '13'"),'Native server executes the First Aid Tent heal');
   let previous,healed=false;for(const frame of frames){const unit=frame.units.find(unit=>unit.key==='core:blackDragon');if(!unit)continue;const health=(unit.count-1)*unit.max+unit.hp;if(previous!==undefined&&health>previous)healed=true;previous=health;}assert(healed,'Native First Aid Tent actually heals a wounded dragon');
   entry.actions={ballistaActed:true,firstAidHealed:true,autocombatFinished:true,frames,after};
  }
  await activePage.close();activePage=null;
 }
 filesystem.writeFileSync(path.join(out,'observed.json'),JSON.stringify(results,null,2));
 const [base,specialist]=results;assert.equal(base.level,specialist.level);
 const percent=specialist.level+9,defense=Math.floor(specialist.level/7)+1;
 for(const key of ['core:ammoCart','core:firstAidTent']){
  const baselineUnit=base.units.find(unit=>unit.key===key),specialistUnit=specialist.units.find(unit=>unit.key===key);
  assert.equal(specialistUnit.maximumHealth,Math.floor(baselineUnit.maximumHealth*(100+percent)/100));
  assert.equal(specialistUnit.defense,baselineUnit.defense+defense);
  assert.equal(specialistUnit.attack,baselineUnit.attack);
  assert.equal(specialistUnit.damageMax,baselineUnit.damageMax>0?baselineUnit.damageMax+Math.floor(specialist.level/10):baselineUnit.damageMax);
 }
 assert.equal(specialist.control.maximumHealth,base.control.maximumHealth);
 assert.equal(specialist.control.damageMax,base.control.damageMax);
 assert.deepEqual(errors,[]);filesystem.writeFileSync(path.join(out,'result.json'),JSON.stringify(results,null,2));
 console.log('Gurnisson source progression applies to three machines and preserves unrelated Goonks.');
 }
}catch(error){if(activePage){filesystem.writeFileSync(path.join(out,'failure-state.json'),JSON.stringify(await state().catch(()=>null),null,2));await activePage.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});}throw error;}
finally{await browser.close();}
