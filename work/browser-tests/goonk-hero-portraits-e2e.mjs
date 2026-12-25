import { readBrowserModuleFromRevision } from './git-browser-reference.mts'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { tavernButtons } from './tavern-actions.mts';
import {chromium, webkit} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const engine = process.env.TEST_BROWSER || 'chromium';
const out = process.env.HERO_PORTRAIT_REVIEW || '/tmp/goonk-hero-portraits';
fs.mkdirSync(out, {recursive:true});
const browser = await ({chromium, webkit})[engine].launch({executablePath: engine === 'chromium' ? process.env.CHROME_PATH : undefined});
const report = [];
try {
 for (const baseline of [true, false]) {
  const context = await browser.newContext({deviceScaleFactor:3, hasTouch:true});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
   const url = new URL(route.request().url());
   if (url.pathname.startsWith('/web/')) {
    const file = findBrowserModuleFile(process.cwd(), url.pathname.slice(1));
    if (!fs.existsSync(file)) return route.abort();
    const type = file.endsWith('.mjs') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : undefined;
    if (baseline && ['/web/mobile-tavern.mjs', '/web/mobile-tavern.css'].includes(url.pathname)) return route.fulfill({contentType:type, body:process.env.HERO_PORTRAIT_BASELINE ? fs.readFileSync(path.join(process.env.HERO_PORTRAIT_BASELINE, path.basename(url.pathname))) : readBrowserModuleFromRevision('HEAD', url.pathname.slice(1))});
    return route.fulfill({path:file, contentType:type});
   }
   return route.fulfill({contentType:'text/html', body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css"><canvas id="canvas" width="800" height="600"></canvas><script>window.calls=[];window.Module={_vcmiMobileEnable(){},_vcmiMobileCommand(...args){calls.push(args)}};window.goonkAssetsReady=Promise.resolve();window.goonkAssetURLs=[];</script><script type="module" src="/web/mobile.mjs"></script>`});
  });
  await (await import('./silent-audio.mjs')).silenceTestAudio(page);
  for (const language of ['fr','en']) for (const [width,height] of [[390,844],[844,390],[568,280]]) {
   await page.setViewportSize({width,height});
   await page.goto('http://localhost/hero-portrait?mobile=1');
   await page.waitForSelector('#mobile-app');
   await page.evaluate(async ({language}) => {
    const {setLanguage} = await import('/web/i18n.mjs');
    setLanguage(language);
   },{language});
   const names=language==='fr'?['Gardien de Bubu','Arcaniste Goonk']:['Bubu Keeper','Goonk Arcanist'];
   await page.evaluate(({names,language}) => {
    // Locale-state uses the public language event, just like the game menu.
    dispatchEvent(new CustomEvent('goonk-language',{detail:language}));
    const source=document.querySelector('#canvas'), ctx=source.getContext('2d');
    ctx.fillStyle='#ff0000';ctx.fillRect(0,0,800,600);
    window.fixture={mode:'dialog',dialogKind:'tavern',turn:true,tavern:{cost:2500,canRecruit:true,rumor:'Test'},tavernHeroes:Object.fromEntries(names.map((name,index)=>[index,{id:900+index,name,className:'Goonk',level:1,rect:{x:0,y:0,w:58,h:64}}]))};
    dispatchEvent(new CustomEvent('goonk-state',{detail:fixture}));
   },{names,language});
   await page.waitForSelector('[data-tavern-portrait]');
   if(!baseline) await page.waitForFunction(()=>document.querySelectorAll('.tavern-identity__portrait--hd').length===2);
   await page.waitForTimeout(150);
   const metrics=await page.locator('[data-tavern-portrait]').evaluateAll(nodes=>nodes.map(c=>({width:c.width,height:c.height,cssWidth:c.clientWidth,cssHeight:c.clientHeight,box:{x:c.getBoundingClientRect().x,y:c.getBoundingClientRect().y,width:c.getBoundingClientRect().width,height:c.getBoundingClientRect().height},rendering:getComputedStyle(c).imageRendering,center:[...c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data]})));
   if(!baseline) for(const m of metrics){assert.equal(m.width,Math.ceil(m.cssWidth*3));assert.equal(m.height,Math.ceil(m.cssHeight*3));assert.notDeepEqual(m.center,[255,0,0,255]);}
   await page.screenshot({path:`${out}/${engine}-${baseline?'before':'after'}-${language}-${width}x${height}.png`});
   report.push({baseline,language,width,height,metrics});
  }
  if(!baseline){
   await page.evaluate(()=>{
    fixture={...fixture,tavern:{cost:2500,canRecruit:true}};
    dispatchEvent(new CustomEvent('goonk-state',{detail:fixture}));
   });
   await page.locator('.tavern-extras').waitFor({state:'detached'});
   assert.equal(await tavernButtons(page).equipment.count(),2);
   await page.evaluate(()=>{fixture={...fixture,turn:false,tavernHeroes:{...fixture.tavernHeroes,0:{...fixture.tavernHeroes[0],name:'Melodia'}}};dispatchEvent(new CustomEvent('goonk-state',{detail:fixture}));});
   await page.waitForFunction(()=>{
    const canvas=document.querySelector('[data-tavern-portrait="0"]');
    if(!canvas||canvas.classList.contains('tavern-identity__portrait--hd'))return false;
    const [red,green,blue,alpha]=canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data;
    return red===255&&green===0&&blue===0&&alpha===255;
   });
   assert(await tavernButtons(page).recruit.first().isDisabled());
   const pixel=await page.locator('[data-tavern-portrait="0"]').evaluate(c=>[...c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data]);
   assert.deepEqual(pixel,[255,0,0,255],'Other factions retain their native portrait');
   await page.evaluate(()=>{fixture={...fixture,turn:true};dispatchEvent(new CustomEvent('goonk-state',{detail:fixture}));});
   await tavernButtons(page).recruit.nth(1).click();
   assert.deepEqual(await page.evaluate(()=>calls.at(-1)),[86,1,901,0,0,0]);
   await tavernButtons(page).equipment.first().click();
   assert.deepEqual(await page.evaluate(()=>calls.at(-1)),[72,0,0,0,0,0]);

  }
  assert.deepEqual(errors,[]);
  await context.close();
 }
 for(const after of report.filter(r=>!r.baseline)){
  const before=report.find(r=>r.baseline&&r.language===after.language&&r.width===after.width);
  after.metrics.forEach((m,i)=>{for(const key of ['width','height'])assert(Math.abs(m.box[key]-before.metrics[i].box[key])<=2,'Portrait geometry preserved');});
 }
 fs.writeFileSync(`${out}/${engine}.json`,JSON.stringify(report,null,2));
 console.log('PASS',engine,'HD portraits, DPR 3, both languages, portrait/landscape, native fallback and commands');
} finally {await browser.close();}
