import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import{chromium}from'playwright-core';import assert from'node:assert/strict';import fs from'node:fs';import path from'node:path';
const origin=process.env.GOONK_TEST_ORIGIN||'http://127.0.0.1:8782',out=process.env.REVIEW_OUTPUT||'/tmp/goonk-creature-upgrades-native';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}),c=await browser.newContext({viewport:{width:430,height:873},hasTouch:true}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=f=>p.waitForFunction(f,null,{timeout:120000}),cmd=(...v)=>p.evaluate(v=>Module._vcmiMobileCommand(...v),[...v,...Array(6-v.length).fill(0)]);
try{
 await p.route('**/web/**',route=>{
  const requested=new URL(route.request().url()).pathname.split('/web/')[1];
  const file=findBrowserModuleFile(process.cwd(),'web/'+requested);
  return fs.existsSync(file)?route.fulfill({path:file}):route.abort();
 });
 await (await import('./silent-audio.mjs')).silenceTestAudio(p);
 await p.goto(origin+'/game.html?mobile=1');
 const engine=(await(await p.request.get(origin+'/asset-manifest.json')).json()).engine;
 fs.writeFileSync(path.join(out,'engine.json'),JSON.stringify(engine,null,2));
 await wait(()=>window.goonkMobileState?.mode==='menu'&&window.goonkSessionRecovery?.phase==='done');
 await cmd(20,1);
 await wait(()=>goonkMobileState.mode==='lobby'&&goonkMobileState.lobbyReady);
 await p.getByRole('button',{name:/Browse maps|Parcourir les cartes/i}).tap();
 const scenarios=p.getByRole('dialog',{name:/Adventure map|Carte d’aventure/i});
 await scenarios.getByRole('searchbox').fill('Goonks');
 await scenarios.getByRole('button',{name:/Goonks(?:-WoG)?/i}).first().tap();
 await wait(()=>/goonks/i.test(goonkMobileState.selectedMap));
 await p.getByRole('button',{name:/^(Starting faction|Faction de départ)/i}).first().tap();
 const castles=p.getByRole('dialog',{name:/Your castle|Ton château/i});
 await castles.getByRole('button',{name:/^Goonks?$/i}).tap();
 await wait(()=>goonkMobileState.factions.some(faction=>faction.key==='goonk:goonk'&&faction.id===goonkMobileState.selectedFaction));
 await p.getByRole('button',{name:/Start adventure|Commencer l’aventure/i}).tap();
 await wait(()=>goonkMobileState.mode==='map'&&goonkMobileState.towns?.length);
 await cmd(5,0);
 await wait(()=>goonkMobileState.mode==='town');
 await cmd(29,4);
 await wait(()=>goonkMobileState.recruits?.some(unit=>unit.level===0&&unit.variant>0));
 const base=await p.evaluate(()=>goonkMobileState.recruits.find(u=>u.level===0&&u.variant===0));await cmd(9,0,0,3);await p.waitForFunction(id=>goonkMobileState.armies[0].slots.some(u=>u?.id===id&&u.count>=3),base.id);const target=await p.evaluate(id=>{const a=goonkMobileState.armies[0];return{army:a.id,slot:a.slots.findIndex(u=>u?.id===id),count:a.slots.find(u=>u?.id===id).count};},base.id);await cmd(41,target.army,target.slot);await wait(()=>goonkMobileState.mode==='creature'&&goonkMobileState.creatureUpgrades?.length);
 assert.equal(await p.locator('.creature-roster').count(),0);assert.equal(await p.locator('[data-unit-army]').count(),0);const options=await p.evaluate(()=>goonkMobileState.creatureUpgrades);const evolution=options.find(u=>u.affordable);assert(evolution);const before=await p.evaluate(()=>goonkMobileState.resources);assert(await p.locator('[data-upgrade="'+evolution.id+'"]').isVisible());await cmd(59,-999);await p.waitForTimeout(350);assert.equal(await p.evaluate(()=>goonkMobileState.mode),'creature');assert.deepEqual(await p.evaluate(()=>goonkMobileState.resources),before,'Invalid target must not spend resources');
 for(const size of[{width:390,height:844},{width:716,height:279},{width:844,height:390}]){await p.setViewportSize(size);await p.waitForTimeout(150);const action=p.locator('[data-upgrade="'+evolution.id+'"]');await action.scrollIntoViewIfNeeded();const box=await action.boundingBox();assert(box&&box.height>=48&&box.x>=0&&box.y>=0&&box.x+box.width<=size.width+1&&box.y+box.height<=size.height+1,'Native detail action stays reachable '+JSON.stringify({size,box}));assert(await action.evaluate(n=>{const r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'Native action is not covered');assert(await action.evaluate(n=>!!n.closest('.MuiDialog-paper')&&n.classList.contains('MuiButton-root')),'Native action belongs to an actual MUI Dialog');await p.screenshot({path:path.join(out,'detail-'+size.width+'.png')});}
 await p.evaluate(()=>{window.upgradeCalls=[];const original=Module._vcmiMobileCommand;Module._vcmiMobileCommand=(...args)=>{if(args[0]===59)upgradeCalls.push(args);return original(...args);};});await p.locator('[data-upgrade="'+evolution.id+'"]').tap();await p.waitForFunction(({army,slot,id})=>goonkMobileState.mode==='creature'&&goonkMobileState.creatureUnit?.id===id,{...target,id:evolution.id});assert.deepEqual(await p.evaluate(()=>upgradeCalls.map(args=>args.slice(0,2))),[[59,evolution.id]],'One real native upgrade command');const after=await p.evaluate(()=>goonkMobileState);assert.equal(after.creatureUnit.count,target.count);for(let i=0;i<before.length;i++)assert.equal(before[i]-after.resources[i],evolution.cost[i]||0,'Exact upgrade cost resource '+i);console.log('PASS native paid upgrade',base.name,'→',evolution.name,JSON.stringify(evolution.cost));
 await cmd(43);await wait(()=>goonkMobileState.mode==='town');const family=await p.evaluate(()=>goonkMobileState.recruits.filter(u=>u.level===0).map(u=>u.id));await cmd(30,0);await wait(()=>goonkMobileState.mode==='recruit');assert.equal(await p.locator('.recruit-choices button:visible').count(),0);const previews=await p.evaluate(()=>goonkMobileState.previewUnits.map(u=>u.id));assert(previews.every(id=>family.includes(id)));if(previews.length>1){await p.locator('.recruit-variants button').nth(1).tap();await p.waitForFunction(id=>goonkMobileState.recruitUnit.id===id,previews[1]);}for(const size of [{width:430,height:873},{width:932,height:430}]){await p.setViewportSize(size);await p.waitForTimeout(100);assert.equal(await p.locator('[data-recruit-level]:visible').count(),0);assert.equal(await p.locator('.creature-roster').count(),0);}assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({passed:true,engine,from:base.name,to:evolution.name,cost:evolution.cost,count:target.count,detailSizes:[{width:390,height:844},{width:716,height:279},{width:844,height:390}],nativeUpgradeCommands:await p.evaluate(()=>upgradeCalls.map(args=>args.slice(0,2)))},null,2));console.log('PASS recruitment shows only selected dwelling family in portrait and landscape');
}catch(e){await p.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});console.log('STATE',JSON.stringify(await p.evaluate(()=>({state:window.goonkMobileState}))));throw e;}finally{await browser.close();}
