import { readBrowserModuleFromRevision } from './git-browser-reference.mts';
import {chromium,webkit} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {silenceTestAudio} from './silent-audio.mjs';
const origin=process.env.REAL_UI_ORIGIN||'http://127.0.0.1:8941';
const output=process.env.REAL_UI_CAPTURE_OUTPUT||'/tmp/heroes-real-ui-captures';fs.mkdirSync(output,{recursive:true});
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const nativeSeed=11543;
const formats={phone:[[360,640],[320,568],[640,360],[568,280]],tablet:[[820,1180],[1180,820]]};
const format=process.env.REAL_UI_FORMAT||'phone';
const engines={chromium,webkit};
const browserName=process.env.REAL_UI_BROWSER||'chromium';
const language=process.env.REAL_UI_LANGUAGE||'fr';
assert(Object.hasOwn(formats,format),'REAL_UI_FORMAT must be phone or tablet');
assert(Object.hasOwn(engines,browserName),'REAL_UI_BROWSER must be chromium or webkit');
assert(['fr','en'].includes(language),'REAL_UI_LANGUAGE must be fr or en');
const report={scope:'Real native game and production UI factories; CSS-only design preview',format,browser:browserName,language,nativeSeed,engineArchive:'outputs/vcmi-wasm-goonk-0.4.272-engine.tar.gz',engineArchiveSha256:sha(fs.readFileSync('outputs/vcmi-wasm-goonk-0.4.272-engine.tar.gz')),prototypeCssSha256:sha(fs.readFileSync('docs/design-prototypes/material3/real-prototype.css')),samples:[],errors:[]};
const screens=[['town','Château'],['fort','Hall de recrutement'],['hero','Armée du héros'],['equipment','Équipement du héros'],['skills','Compétences du héros'],['marketplace','Marché'],['mageGuild1','Guilde des mages'],['tavern','Recrutement des héros'],['blacksmith','Machines de guerre'],['spellbook','Grimoire'],['map','Carte d’aventure'],['settings','Paramètres']];
const browser=await engines[browserName].launch({headless:true});
try{
 const viewport=format==='tablet'?{width:1440,height:1440}:{width:1280,height:1000};
 const page=await browser.newPage({viewport});await silenceTestAudio(page);
 await page.addInitScript((seed)=>{
  sessionStorage.setItem('heroes-goonk.storage-failed','true');
  let engine;
  Object.defineProperty(window,'Module',{configurable:true,get:()=>engine,set:(nextEngine)=>{
   engine=nextEngine;
   let callMain;
   Object.defineProperty(nextEngine,'callMain',{
    configurable:true,
    set:(entryPoint)=>{callMain=entryPoint;},
    get:()=>function(...argumentsList){
     const configDirectory='/home/web_user/.config/vcmi';
     const configPath=configDirectory+'/settings.json';
     const filesystem=nextEngine.FS;
     filesystem.mkdirTree(configDirectory);
     const preferences=filesystem.analyzePath(configPath).exists
      ? JSON.parse(filesystem.readFile(configPath,{encoding:'utf8'}))
      : {};
     preferences.server??={};
     preferences.server.seed=seed;
     filesystem.writeFile(configPath,JSON.stringify(preferences));
     return callMain.apply(this,argumentsList);
    },
   });
  }});
 },nativeSeed);
 page.on('pageerror',error=>report.errors.push(error.message));
 if(process.env.REAL_UI_REF)await page.route('**/web/**',route=>{const file='web/'+new URL(route.request().url()).pathname.split('/web/')[1];if(/\.(mjs|css)$/.test(file)){try{return route.fulfill({body:readBrowserModuleFromRevision(process.env.REAL_UI_REF,file),contentType:file.endsWith('.css')?'text/css':'text/javascript'});}catch{}}return route.continue();});
 await page.goto(origin+'/real-preview.html?language='+language);
 await page.waitForFunction(()=>window.realPrototype?.ready(),null,{timeout:240000});
 const frame=page.frameLocator('#game');
 assert.equal(await frame.locator('html').getAttribute('lang'),language,'Exact in-game language');
 for(const [screen,label]of screens.filter(([screen])=>!process.env.REAL_UI_SCREENS||process.env.REAL_UI_SCREENS.split(',').includes(screen))){
  await page.evaluate(screen=>realPrototype.openScreen(screen),screen);
  await page.waitForTimeout(900);
  for(const [width,height]of formats[format]){
   await page.evaluate(({width,height})=>{
    const stage=document.querySelector('#stage');
    const frame=document.querySelector('#game');
    stage.style.maxWidth=`${Math.max(1100,width+24)}px`;
    frame.style.width=`${width}px`;
    frame.style.height=`${height}px`;
   },{width,height});
   await frame.locator('html').evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
   for(const design of (process.env.REAL_UI_DESIGNS||'current,heroes').split(',')){
    await page.selectOption('#design',design);await page.waitForTimeout(180);
    const metadata=await frame.locator('html').evaluate((html)=>{
     const s=goonkMobileState;
     const tavernHeroes=Object.values(s.tavernHeroes??{}).map(({id:heroId,name})=>({heroId,name}));
     return {viewport:{width:innerWidth,height:innerHeight},mode:s.mode,dialogKind:s.dialogKind||null,nativeWindowToken:s.windowToken,tavernHeroes,hasNativeEngine:typeof Module._vcmiMobileCommand==='function'&&!!Module.HEAPU8,canvases:[...document.querySelectorAll('#mobile-app canvas')].filter(c=>c.getBoundingClientRect().width>0).length,placeholderCount:document.querySelectorAll('.hg-device,.hg-battle,.hg-map,.hg-art').length,visualGeometry:[...document.querySelectorAll('.hall-art canvas,.creature-stage canvas,.hero-face,.hero-army-slot-art canvas,.hero-army-slot-art img,.tavern-hero canvas,.blacksmith-unit canvas')].filter(n=>n.getBoundingClientRect().width&&n.getBoundingClientRect().height&&!n.closest('[hidden]')).map(n=>{const r=n.getBoundingClientRect();return {tag:n.tagName,key:n.className?.baseVal??n.className,subject:n.dataset.hallIcon??null,width:r.width,height:r.height,sourceWidth:n.width,sourceHeight:n.height};})};
    });
    assert.deepEqual(metadata.viewport,{width,height},'Exact inner viewport');
    assert(metadata.hasNativeEngine,'Real WASM engine must be running');assert.equal(metadata.placeholderCount,0,'No handcrafted mock widgets');
    const image=await frame.locator('#mobile-app').screenshot({type:'jpeg',quality:87});
    const digest=sha(image),file=`${screen}-${width}x${height}-${design}-${digest.slice(0,12)}.jpg`;
    fs.writeFileSync(path.join(output,file),image);
    report.samples.push({screen,label,width,height,design,file,sha256:digest,...metadata});
   }
  }
  console.log('Captured real native screen:',screen);
 }
 assert.deepEqual(report.errors,[]);
 fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PASS',report.samples.length,'real native captures; no mocked engine, UI models or placeholder art');
}finally{await browser.close();}
