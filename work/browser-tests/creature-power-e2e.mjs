import {chromium,webkit} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {silenceTestAudio} from './silent-audio.mjs';
import {stateFor} from './material-screen-cases.mjs';
const out=process.env.POWER_OUTPUT||'/tmp/goonk-power-review';fs.mkdirSync(out,{recursive:true});
const before=process.env.REVIEW_BASELINE==='1',native=process.env.NATIVE_REVIEW==='1',engine=process.env.TEST_BROWSER==='webkit'?webkit:chromium;
const report={before,native,cases:[],errors:[]},browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{})});let page;
try{
 page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await silenceTestAudio(page);
 page.on('pageerror',error=>report.errors.push(error.message));
 if(before)await page.route(/\/web\/creature-(exchange-advisor|advice-dialog)\.mjs$/,route=>route.fulfill({contentType:'text/javascript',body:execFileSync('git',['show','HEAD:web/'+new URL(route.request().url()).pathname.split('/').at(-1)])}));
 let units;
 if(native){
  const fixture=execFileSync('python3',['-c',`import io,json,sys,zipfile
out=io.BytesIO()
faction=json.load(open('mod/goonk/Content/config/faction.json'))['goonk']['town']
with zipfile.ZipFile('maps/000-Goonk.vmap') as src,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dst:
 for name in src.namelist():
  data=src.read(name)
  if name=='objects.json':
   objects=json.loads(data);town=next(o for o in objects if o.get('instanceName')=='goonkTown')
   town['options']['buildings']={'allOf':['goonk:'+k for k in ['villageHall','fort','tavern']+[k for k in faction['buildings'] if k.startswith('dwelling')]]}
   data=json.dumps(objects).encode()
  dst.writestr(name,data)
sys.stdout.buffer.write(out.getvalue())`]);
  const wait=fn=>page.waitForFunction(fn,null,{timeout:180000}),cmd=(...args)=>page.evaluate(args=>Module._vcmiMobileCommand(...args),[...args,...Array(6-args.length).fill(0)]);
  await page.goto((process.env.GOONK_TEST_ORIGIN||'http://127.0.0.1:8796')+'/game.html?mobile=1');
  await wait(()=>window.goonkMobileState?.mode==='menu'&&goonkSessionRecovery?.phase==='done');
  await page.evaluate(bytes=>Module.FS.writeFile('/home/web_user/.local/share/vcmi/Maps/003-Goonks-WoG.vmap',new Uint8Array(bytes)),[...fixture]);
  await cmd(20,1);await wait(()=>goonkMobileState.mode==='lobby'&&goonkMobileState.lobbyReady);
  const index=await page.evaluate(()=>goonkMobileState.maps.find(m=>m.path==='MAPS/003-Goonks-WoG').index);
  await cmd(24,index);await page.waitForTimeout(300);await cmd(22);await wait(()=>goonkMobileState.mode==='map'&&goonkMobileState.turn);
  await cmd(5,0);await wait(()=>goonkMobileState.mode==='town');await cmd(54);await wait(()=>goonkMobileState.mode==='fort');
  units=await page.evaluate(()=>['goonk:adibouRoyal','goonk:paingpaingExalted','goonk:maillemailleSolar'].map(key=>goonkMobileState.fortFamilies.flatMap(f=>f.variants).find(u=>u.key===key)));
  assert(units.every(Boolean));
 }else{
  await page.route('**/web/**',route=>{const file=path.resolve('web',new URL(route.request().url()).pathname.split('/web/')[1]);if(before&&/creature-(exchange-advisor|advice-dialog)\.mjs$/.test(file))return route.fallback();return fs.existsSync(file)?route.fulfill({path:file}):route.abort();});
  await page.route('**/opfs-worker.js',route=>route.fulfill({contentType:'text/javascript',body:'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};'}));
  await page.route('**/power-review?mobile=1',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=/web/mobile.css><link rel=stylesheet href=/web/hero-exchange.css><link rel=stylesheet href=/web/h3-theme.css><canvas id=canvas width=800 height=600></canvas><script>window.calls=[];Module={_vcmiOnlineRoomAction(){},_vcmiMobileEnable(){},_vcmiMobileCommand(...args){calls.push(args)},_vcmiMobilePointer(){}};</script><script type=module src=/web/mobile.mjs></script>'}));
  await page.goto('http://localhost/power-review?mobile=1');await page.waitForSelector('#mobile-app');
  await page.evaluate(state=>dispatchEvent(new CustomEvent('goonk-state',{detail:state})),stateFor(['map',{mode:'map'}]));
  const definitions=JSON.parse(fs.readFileSync('mod/goonk/Content/config/creatures.json'));
  units=['adibouRoyal','paingpaingExalted','maillemailleSolar'].map((key,id)=>{const c=definitions[key];return{key:'goonk:'+key,id,name:c.name.singular,attack:c.attack,defense:c.defense,damageMin:c.damage.min,damageMax:c.damage.max,health:c.hitPoints,speed:c.speed,aiValue:c.aiValue,fightValue:c.fightValue,shots:c.shots||0,abilities:[c.description]};});
 }
 for(const language of['fr','en'])for(const [width,height]of[[390,844],[844,390],[568,280]]){
  await page.setViewportSize({width,height});
  const advice=await page.evaluate(async({units,language})=>{
   (await import('/web/i18n.mjs')).setLanguage(language);
   const {adviseCreatureExchange}=await import('/web/creature-exchange-advisor.mjs'),{openCreatureAdviceDialog}=await import('/web/creature-advice-dialog.mjs');
   const candidate={...units[0],count:4},roster=[{...units[1],count:79,slot:0},...Array.from({length:6},(_,i)=>({...units[2],id:units[2].id+i+1000,slot:i+1,count:1000}))];
   const advice=adviseCreatureExchange(candidate,roster,language);
   openCreatureAdviceDialog({container:document.querySelector('#mobile-app'),unit:candidate,advice,fr:language==='fr',belowTop:true});return advice;
  },{units,language});
  await page.waitForTimeout(200);
  const dialog=page.locator('dialog.exchange-advice-dialog');assert(await dialog.isVisible());
  if(!before){assert.equal(advice.verdict,'not-recommended');assert.equal(advice.targetUnit.key,'goonk:paingpaingExalted');assert(advice.candidateScore<advice.targetScore);const rows=Object.fromEntries(advice.comparison.map(row=>[row.key,row]));assert.equal(rows.attacks.targetDisplay,'3');assert.equal(rows.magicDamage.candidateDisplay,'50');}
  const geometry=await page.evaluate(()=>{const dialog=document.querySelector('dialog.exchange-advice-dialog'),body=dialog.querySelector('.exchange-advice-dialog__body'),head=dialog.querySelector('header'),top=document.querySelector('.mobile-top');return{body:body.getBoundingClientRect().toJSON(),header:head.getBoundingClientRect().toJSON(),dialog:dialog.getBoundingClientRect().toJSON(),top:top.getBoundingClientRect().toJSON(),scrollable:body.scrollHeight>body.clientHeight};});
  assert(geometry.dialog.y>=geometry.top.bottom-1,'Recruitment advice preserves kingdom chrome');
  if(width>height)assert(geometry.header.x>=geometry.body.right-1,'Title and close stay in right rail');
  if(!before)assert(geometry.scrollable,'Long comparison scrolls vertically');
  await page.screenshot({path:path.join(out,(before?'before':'after')+'-'+language+'-'+width+'.png')});
  await dialog.locator('.exchange-advice-dialog__body').evaluate(node=>node.scrollTop=node.scrollHeight);await page.waitForTimeout(60);
  await page.screenshot({path:path.join(out,(before?'before':'after')+'-'+language+'-'+width+'-bottom.png')});
  report.cases.push({language,width,height,verdict:advice.verdict,candidate:advice.candidateScore,target:advice.targetScore,delta:advice.deltaPercent,geometry});
  await dialog.locator('[data-advice-close]').last().tap();await dialog.waitFor({state:'detached'});
 }
 assert.deepEqual(report.errors,[]);console.log('PASS',native?'native creature data':'public creature data',before?'before':'after',report.cases.length,'bilingual comparison/orientation cases');
}catch(error){report.failure=error.message;if(page)await page.screenshot({path:path.join(out,'failure.png')});throw error;}
finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser.close();}
