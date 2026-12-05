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
   const units=['maillemaille','maillemailleRoyal','maillemailleExalted','maillemailleSolar','adibou','adibouRoyal'].map((key,index)=>{const u=creatures[key];return{id:350+index,key:'goonk:'+key,name:u.name.singular,level:index<4?6:7,rank:index<4?index:index-4,count:0,built:true,cost:[0,0,0,0,0,1,3500,0],attack:u.attack,defense:u.defense,health:u.hitPoints,speed:u.speed,damageMin:u.damage.min,damageMax:u.damage.max};});
   const context=document.querySelector('#canvas').getContext('2d');context.fillStyle='rgb(0,0,200)';context.fillRect(0,0,800,600);
   window.selectNativeHallPreview=id=>{
    const u=units.find(u=>u.id===id);
    window.goonkCreaturePreviewAtlas=document.createElement('canvas');goonkCreaturePreviewAtlas.width=256;goonkCreaturePreviewAtlas.height=256;
    goonkCreaturePreviewAtlas.getContext('2d').fillStyle='rgb(200,0,0)';goonkCreaturePreviewAtlas.getContext('2d').fillRect(0,0,100,130);
    window.goonkCreaturePreviewRects=new Map([[id+1000,{x:0,y:0,w:100,h:130}]]);window.goonkCreaturePreviewVersion=(window.goonkCreaturePreviewVersion||0)+1;
    const live={...u,previewAtlas:true,previewKey:id+1000,preview:{x:330,y:220,w:100,h:130}},grid={...u,previewAtlas:true,previewKey:id+2000,preview:{x:169,y:425,w:100,h:120}};
    dispatchEvent(new CustomEvent('goonk-state',{detail:{mode:'fort',turn:true,rect:{x:0,y:0,w:800,h:600},resources:[50,50,50,50,50,50,50000,50],armies:[],fortRows:[],fortSelectedId:id,fortFamilies:[6,7].map(level=>({level,count:0,variants:units.filter(u=>u.level===level)})),previewUnits:[live,grid]}}));
   };
   selectNativeHallPreview(355);
  },creatures);
  for(const [width,height]of[[320,568],[390,844],[568,280],[844,390],[820,1180],[1180,820]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(300);
   await page.emulateMedia({reducedMotion:'no-preference'});
   const hallLayout=await page.locator('.hall-form').evaluateAll(cards=>cards.map(card=>{
    const artwork=card.querySelector('.hall-art').getBoundingClientRect();
    const name=card.querySelector('.hall-form-name').getBoundingClientRect();
    const price=card.querySelector('.hall-quick-info').getBoundingClientRect();
    return {creatureId:card.dataset.familySelect,artHeight:artwork.height,artBottom:artwork.bottom,nameTop:name.top,nameBottom:name.bottom,priceTop:price.top};
   }));
   for(const tile of hallLayout){
    assert(tile.artHeight>0&&tile.artBottom<=tile.nameTop+1&&tile.nameBottom<=tile.priceTop+1,
     'Artwork, name and cost have separate space '+JSON.stringify({language,width,height,...tile}));
    if(width===320)assert(tile.artHeight>=32,'Long evolution names leave room for the creature artwork');
   }
   for(const id of[352,353,354,355]){
    await page.locator(`[data-family-select="${id}"]`).tap();await page.evaluate(id=>selectNativeHallPreview(id),id);
    await page.waitForFunction(id=>{const c=document.querySelector('[data-hall-icon="'+id+'"]');if(!c?.width)return false;const d=c.getContext('2d').getImageData(c.width/2|0,c.height/2|0,1,1).data;return d[0]===200&&d[2]===0;},id);
    await page.evaluate(()=>{const c=goonkCreaturePreviewAtlas.getContext('2d');c.fillStyle='rgb(0,200,0)';c.fillRect(0,0,100,130);goonkCreaturePreviewVersion++;});
    await page.waitForFunction(id=>{const c=document.querySelector('[data-hall-icon="'+id+'"]');const d=c.getContext('2d').getImageData(c.width/2|0,c.height/2|0,1,1).data;return d[1]===200&&d[2]===0;},id);
    assert(await page.locator('[data-hall-buy]').isDisabled(),'Zero stock never stops the selected creature animation');
    assert.equal(await page.locator('.hall-total').count(),0,'The redundant total is absent from the DOM');
    assert.equal(await page.locator('.hall-unit-price').getAttribute('aria-label'),language==='fr'?'Coût unitaire':'Unit cost');
   }
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(()=>[...document.querySelectorAll('.hall-family:last-child [data-hall-icon]')].every(c=>c._hallPaint?.[0] instanceof HTMLImageElement));
   assert.equal(await page.locator('.hall-form').count(),6);
   for(const canvas of await page.locator('.hall-family:last-child [data-hall-icon]').all())assert(await canvas.evaluate(c=>c.getContext('2d').getImageData(0,0,1,1).data[3]===0),'Portrait cutout keeps transparent corners');
   await page.screenshot({path:path.join(out,language+'-'+width+'.png')});
  }
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS rank III/IV and Adibou: uploaded live preview, zero stock, HD fallback, English/French, portrait/landscape.');
}finally{await browser.close();}
