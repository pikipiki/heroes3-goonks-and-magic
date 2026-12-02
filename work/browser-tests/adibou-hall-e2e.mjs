import {chromium,webkit} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {silenceTestAudio} from './silent-audio.mjs';
const origin=process.env.GOONK_TEST_ORIGIN||'http://127.0.0.1:8794';
const out=process.env.ADIBOU_OUTPUT||'/tmp/goonk-adibou-hall';fs.mkdirSync(out,{recursive:true});
const creatures=JSON.parse(fs.readFileSync('mod/goonk/Content/config/creatures.json'));
const engine=process.env.ADIBOU_BROWSER==='webkit'?webkit:chromium;
const browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{})});
try{
 for(const language of['en','fr']){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[];await silenceTestAudio(page);
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(language=>localStorage.setItem('heroes-goonk.language',language),language);
  await page.route('**/adibou-hall?mobile=1',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=/web/mobile.css><link rel=stylesheet href=/web/h3-theme.css><link rel=stylesheet href=/web/mobile-upgrade.css><canvas id=canvas width=800 height=600></canvas><script>window.calls=[];Module={_vcmiMobileEnable(){},_vcmiMobileCommand(...args){calls.push(args)}};</script><script type=module src=/web/mobile.mjs></script>'}));
  await page.goto(origin+'/adibou-hall?mobile=1');await page.waitForSelector('#mobile-app');
  await page.evaluate(creatures=>{
   const units=['adibou','adibouRoyal'].map((key,rank)=>{const u=creatures[key];return{id:354+rank,key:'goonk:'+key,name:u.name.singular,level:7,rank,count:4,built:true,cost:[0,0,0,0,0,rank+1,3500+700*rank,0],attack:u.attack,defense:u.defense,health:u.hitPoints,speed:u.speed,damageMin:u.damage.min,damageMax:u.damage.max};});
   const context=document.querySelector('#canvas').getContext('2d');context.fillStyle='rgb(200,0,0)';context.fillRect(0,0,100,120);context.fillStyle='rgb(0,0,200)';context.fillRect(200,0,100,130);
   const card={...units[1],preview:{x:0,y:0,w:100,h:120}},obsolete={...units[1],preview:{x:200,y:0,w:100,h:130}};
   dispatchEvent(new CustomEvent('goonk-state',{detail:{mode:'fort',turn:true,rect:{x:0,y:0,w:800,h:600},resources:[50,50,50,50,50,50,50000,50],armies:[],fortRows:[],fortSelectedId:355,fortFamilies:[{level:7,count:4,variants:units}],previewUnits:[card,obsolete]}}));
  },creatures);
  await page.locator('[data-family-select="355"]').tap();
  const active=page.locator('[data-hall-icon="355"]');
  await page.waitForFunction(()=>{const c=document.querySelector('[data-hall-icon="355"]');if(!c?.width)return false;const d=c.getContext('2d').getImageData(c.width/2|0,c.height/2|0,1,1).data;return d[0]===200&&d[2]===0;});
  // The selected card keeps painting the live source, rather than a static replacement.
  await page.evaluate(()=>{const c=document.querySelector('#canvas').getContext('2d');c.fillStyle='rgb(0,200,0)';c.fillRect(0,0,100,120);});
  await page.waitForFunction(()=>{const c=document.querySelector('[data-hall-icon="355"]');const d=c.getContext('2d').getImageData(c.width/2|0,c.height/2|0,1,1).data;return d[1]===200&&d[2]===0;});
  assert(await active.isVisible());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-hall-icon]')].every(c=>c._hallPaint?.[0] instanceof HTMLImageElement));
  for(const [width,height]of[[390,844],[844,390]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(300);
   assert.equal(await page.locator('.hall-form').count(),2);
   for(const canvas of await page.locator('[data-hall-icon]').all())assert(await canvas.evaluate(c=>c.getContext('2d').getImageData(0,0,1,1).data[3]===0),'Portrait cutout keeps transparent corners');
   await page.screenshot({path:path.join(out,language+'-'+width+'.png')});
  }
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS Adibou hall: correct live preview after inspection, both HD portraits, English/French, portrait/landscape.');
}finally{await browser.close();}
