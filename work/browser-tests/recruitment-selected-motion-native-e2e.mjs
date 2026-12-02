import {chromium,webkit} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {silenceTestAudio} from './silent-audio.mjs';
const out=process.env.REVIEW_OUTPUT||'/tmp/goonk-selected-motion';fs.mkdirSync(out,{recursive:true});
const baseline=process.env.REVIEW_BASELINE==='1',report={baseline,cases:[],errors:[]};
const fixture=execFileSync('python3',['-c',`import io,json,sys,zipfile
out=io.BytesIO()
faction=json.load(open('mod/goonk/Content/config/faction.json'))['goonk']['town']
with zipfile.ZipFile('maps/000-Goonk.vmap') as src,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dst:
 for name in src.namelist():
  data=src.read(name)
  if name=='objects.json':
   objects=json.loads(data);town=next(o for o in objects if o.get('instanceName')=='goonkTown')
   town['options']['buildings']={'allOf':['goonk:'+k for k in ['villageHall','fort','tavern']+list(k for k in faction['buildings'] if k.startswith('dwelling'))]}
   data=json.dumps(objects).encode()
  dst.writestr(name,data)
sys.stdout.buffer.write(out.getvalue())`]);
const engine=process.env.TEST_BROWSER==='webkit'?webkit:chromium;
const browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{})});
let page;
try{
 page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await silenceTestAudio(page);
 await page.addInitScript(language=>localStorage.setItem('heroes-goonk.language',language),process.env.TEST_LANGUAGE||'fr');
 page.on('pageerror',error=>report.errors.push(error.message));
 if(baseline)await page.route(/\/web\/(creature-preview-source|recruitment-families)\.mjs$/,route=>{
  const file='web/'+new URL(route.request().url()).pathname.split('/').at(-1);
  return route.fulfill({contentType:'text/javascript',body:execFileSync('git',['show','HEAD:'+file])});
 });
 if(baseline)await page.route('**/asset-manifest.json',async route=>{
  const response=await route.fetch(),manifest=await response.json();
  manifest.files=manifest.files.filter(file=>!file.path.endsWith('Mods/goonk/Content/config/mobile-creature-focus.json'));
  return route.fulfill({response,json:manifest});
 });
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:180000});
 const cmd=(...args)=>page.evaluate(args=>Module._vcmiMobileCommand(...args),[...args,...Array(6-args.length).fill(0)]);
 await page.goto((process.env.GOONK_TEST_ORIGIN||'http://127.0.0.1:8796')+'/game.html?mobile=1');
 await wait(()=>window.goonkMobileState?.mode==='menu'&&goonkSessionRecovery?.phase==='done');
 await page.evaluate(bytes=>Module.FS.writeFile('/home/web_user/.local/share/vcmi/Maps/003-Goonks-WoG.vmap',new Uint8Array(bytes)),[...fixture]);
 await cmd(20,1);await wait(()=>goonkMobileState.mode==='lobby'&&goonkMobileState.lobbyReady);
 const index=await page.evaluate(()=>goonkMobileState.maps.find(m=>m.path==='MAPS/003-Goonks-WoG').index);
 await cmd(24,index);await page.waitForTimeout(300);await cmd(22);await wait(()=>goonkMobileState.mode==='map'&&goonkMobileState.turn);
 await cmd(5,0);await wait(()=>goonkMobileState.mode==='town');await cmd(54);await wait(()=>goonkMobileState.mode==='fort'&&goonkMobileState.fortFamilies?.length===8);
 const units=await page.evaluate(keys=>keys.map(key=>goonkMobileState.fortFamilies.flatMap(f=>f.variants).find(u=>u.key==='goonk:'+key)),['paingpaingExalted','bobopeExalted','maillemailleExalted','maillemailleSolar','adibou','adibouRoyal']);
 assert(units.every(Boolean));
 for(const [width,height]of[[390,844],[844,390]]){
  await page.setViewportSize({width,height});
  for(const unit of units){
   await page.locator(`[data-family-select="${unit.id}"]`).tap();await wait(id=>goonkMobileState.fortSelectedId===id,unit.id);await page.waitForTimeout(500);
   const sample=await page.evaluate(async id=>{
    const canvas=document.querySelector('[data-hall-icon="'+id+'"]'),hashes=new Set(),coverages=[];
    let first=null,left=256,top=256,right=-1,bottom=-1;
    for(let i=0;i<20;i++){
     await new Promise(resolve=>setTimeout(resolve,100));
     const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let hash=2166136261;
     for(let j=0;j<pixels.length;j+=4)hash=Math.imul(hash^pixels[j]^pixels[j+1]<<8^pixels[j+2]<<16^pixels[j+3]<<24,16777619);hashes.add(hash);
     const source=goonkMobileState.previewUnits?.findLast(u=>u.id===id&&goonkCreaturePreviewRects?.has(u.previewKey??id));
     if(source?.key.includes('adibou')){
      const rect=goonkCreaturePreviewRects.get(source.previewKey??id),ctx=goonkCreaturePreviewAtlas.getContext('2d');
      const a=ctx.getImageData(rect.x,rect.y,rect.w,rect.h).data;
      if(!first)first=a;
      else for(let y=0;y<rect.h;y++)for(let x=0;x<rect.w;x++){const at=(y*rect.w+x)*4;if(Math.abs(a[at]-first[at])+Math.abs(a[at+1]-first[at+1])+Math.abs(a[at+2]-first[at+2])>60){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
      coverages.push(Math.max((right-left+1)/rect.w,(bottom-top+1)/rect.h));
     }
    }
    return{distinct:hashes.size,coverages,previewUnits:goonkMobileState.previewUnits?.filter(u=>u.id===id).map(u=>({key:u.previewKey,rect:u.preview,atlas:u.previewAtlas})),uploaded:[...goonkCreaturePreviewRects?.keys()||[]]};
   },unit.id);
   report.cases.push({unit:unit.key,width,height,...sample});
   await page.screenshot({path:path.join(out,(baseline?'before':'after')+'-'+unit.key.split(':').at(-1)+'-'+width+'.png')});
   if(!baseline){assert(sample.distinct>=4,unit.key+' selected card must keep animating: '+sample.distinct);if(unit.key.includes('adibou'))assert(sample.coverages.length&&Math.max(...sample.coverages)>=.78,unit.key+' fills its animation area: '+sample.coverages);}
   console.log(unit.key,width,sample.distinct,sample.coverages.length?Math.max(...sample.coverages):'');
  }
 }
 assert.deepEqual(report.errors,[]);
}catch(error){report.failure=error.message;if(page)await page.screenshot({path:path.join(out,'failure.png')});throw error;}
finally{fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));await browser.close();}
