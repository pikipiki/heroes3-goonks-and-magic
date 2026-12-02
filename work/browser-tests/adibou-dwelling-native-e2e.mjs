import {chromium} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {silenceTestAudio} from './silent-audio.mjs';
const out=process.env.REVIEW_OUTPUT||'/tmp/adibou-dwelling';fs.mkdirSync(out,{recursive:true});
const baseline=process.env.REVIEW_BASELINE==='1',language=process.env.TEST_LANGUAGE||'fr',royal=process.env.REVIEW_FORM==='royal',report={baseline,language,royal,cases:[],errors:[]};
const fixture=execFileSync('python3',['-c',`import io,json,sys,zipfile
out=io.BytesIO()
faction=json.load(open('mod/goonk/Content/config/faction.json'))['goonk']['town']
with zipfile.ZipFile('maps/000-Goonk.vmap') as src,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dst:
 for name in src.namelist():
  data=src.read(name)
  if name=='objects.json':
   objects=json.loads(data);town=next(o for o in objects if o.get('instanceName')=='goonkTown')
   keys=['villageHall','fort','tavern']+[k for k in faction['buildings'] if k.startswith('dwelling') and (${royal?'True':"k!='dwellingUpLvl8'"})]
   town['options']['buildings']={'allOf':['goonk:'+k for k in keys]}
   data=json.dumps(objects).encode()
  dst.writestr(name,data)
sys.stdout.buffer.write(out.getvalue())`]);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});let page;
try{
 page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await silenceTestAudio(page);
 await page.addInitScript(language=>localStorage.setItem('heroes-goonk.language',language),language);
 page.on('pageerror',error=>report.errors.push(error.message));
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:180000});
 const cmd=(...args)=>page.evaluate(args=>Module._vcmiMobileCommand(...args),[...args,...Array(6-args.length).fill(0)]);
 await page.goto((process.env.GOONK_TEST_ORIGIN||'http://127.0.0.1:8796')+'/game.html?mobile=1');
 await wait(()=>window.goonkMobileState?.mode==='menu'&&goonkSessionRecovery?.phase==='done');
 await page.evaluate(bytes=>Module.FS.writeFile('/home/web_user/.local/share/vcmi/Maps/003-Goonks-WoG.vmap',new Uint8Array(bytes)),[...fixture]);
 await cmd(20,1);await wait(()=>goonkMobileState.mode==='lobby'&&goonkMobileState.lobbyReady);
 const index=await page.evaluate(()=>goonkMobileState.maps.find(m=>m.path==='MAPS/003-Goonks-WoG').index);
 await cmd(24,index);await page.waitForTimeout(300);await cmd(22);await wait(()=>goonkMobileState.mode==='map'&&goonkMobileState.turn);
 await cmd(5,0);await wait(()=>goonkMobileState.mode==='town');
 const id=royal?151:150,key=royal?'dwellingUpLvl8':'dwellingLvl8';
 const building=await page.evaluate(id=>goonkMobileState.buildings.find(b=>b.id===id),id);assert(building?.built);
 report.building=building;
 if(!baseline)assert.equal(building.name,language==='fr'?(royal?'Nid royal d’Adibou':'Nid d’Adibou'):(royal?"Adibou's Royal Nest":"Adibou's Nest"));
 for(const [width,height]of[[390,844],[844,390]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(1200);
  await page.screenshot({path:path.join(out,'town-'+width+'.png')});
  if(width<height){assert.equal(await page.locator('[data-town-building="'+id+'"]').count(),1);if(royal)assert.equal(await page.locator('[data-town-building="150"]').count(),0);}
  // Use the real native building command in both layouts, then check recruitment.
  if(width<height)await page.locator('[data-town-building="'+id+'"]').tap();else await cmd(39,id);
  await wait(()=>goonkMobileState.mode==='recruit');
  const recruit=await page.evaluate(()=>goonkMobileState.recruitUnit);assert.equal(recruit.key,royal?'goonk:adibouRoyal':'goonk:adibou');
  await page.waitForTimeout(600);await page.screenshot({path:path.join(out,'recruit-'+width+'.png')});
  report.cases.push({width,height,recruit:recruit.key,building:key});
  await cmd(0);await wait(()=>goonkMobileState.mode==='town');
 }
 await cmd(54);await wait(()=>goonkMobileState.mode==='fort');await page.setViewportSize({width:390,height:844});
 const other=await page.evaluate(()=>goonkMobileState.fortFamilies[7].variants.find(u=>u.key==='goonk:adibouRoyal'));
 await page.locator('[data-family-select="'+other.id+'"]').tap();await page.waitForTimeout(1000);
 await page.screenshot({path:path.join(out,'hall-static-adibou.png')});
 assert.deepEqual(report.errors,[]);console.log('PASS',language,royal?'royal':'base','native town and recruitment, both orientations');
}catch(error){report.failure=error.message;if(page)await page.screenshot({path:path.join(out,'failure.png')});throw error;}
finally{fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));await browser.close();}
