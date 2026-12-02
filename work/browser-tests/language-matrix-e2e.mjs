import {chromium,webkit} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {screenCases,stateFor} from './material-screen-cases.mjs';
import {silenceTestAudio} from './silent-audio.mjs';
const out=process.env.LANGUAGE_OUTPUT||'/tmp/goonk-language-matrix';fs.mkdirSync(out,{recursive:true});
const engine=process.env.TEST_BROWSER==='webkit'?webkit:chromium;
const browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{})});
const report={samples:[],errors:[]};let page;
try{
 page=await browser.newPage({hasTouch:true});await silenceTestAudio(page);
 page.on('pageerror',error=>report.errors.push(error.message));
 await page.route('**/web/**',route=>{const file=path.resolve('web',new URL(route.request().url()).pathname.split('/web/')[1]);return fs.existsSync(file)?route.fulfill({path:file}):route.abort();});
 await page.route('**/opfs-worker.js',route=>route.fulfill({contentType:'text/javascript',body:'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};'}));
 await page.route('**/languages?mobile=1',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">${['mobile','battle-result','loading','game-menu','h3-theme','session-recovery','mobile-upgrade','marketplace','online-login','online-lobby'].map(name=>'<link rel=stylesheet href=/web/'+name+'.css>').join('')}<canvas id=canvas width=800 height=600></canvas><script>window.calls=[];Module={_vcmiOnlineRoomAction(){},_vcmiMobileEnable(){},_vcmiMobileCommand(...args){calls.push(args)},_vcmiMobilePointer(){}};</script><script type=module src=/web/mobile.mjs></script><script type=module src=/web/game-menu.mjs></script>`}));
 await page.goto('http://localhost/languages?mobile=1');await page.waitForSelector('#game-menu-toggle');
 for(const language of['fr','en'])for(const viewport of[{width:390,height:844},{width:844,height:390}]){
  await page.setViewportSize(viewport);await page.evaluate(async language=>(await import('/web/i18n.mjs')).setLanguage(language),language);
  for(const entry of screenCases){
   await page.evaluate(state=>{for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();if(state.dialogKind==='commander')dispatchEvent(new CustomEvent('goonk-state',{detail:{mode:'map'}}));dispatchEvent(new CustomEvent('goonk-state',{detail:state}));},stateFor(entry));await page.waitForTimeout(150);
   for(const selector of entry.slice(2)){
    const target=page.locator(selector);await target.waitFor({state:'attached'});
    if(!await target.isVisible()&&selector.startsWith('[data-hero-tab')){
     const value=await target.getAttribute('data-hero-tab'),field=page.locator('.ui-hero-section-field [role=combobox]');
     const label=await page.locator('[data-ui-hero-section] option[value="'+value+'"]').textContent();
     await field.tap();await page.getByRole('option',{name:label.trim(),exact:true}).tap();
    }else{await target.waitFor({state:'visible'});await target.tap();}
    await page.evaluate(state=>dispatchEvent(new CustomEvent('goonk-state',{detail:state})),stateFor(entry));await page.waitForTimeout(80);
   }
   const sample=await page.evaluate(async language=>{
    const {translate}=await import('/web/i18n.mjs');
    const labels=[...document.querySelectorAll('#mobile-app button,#mobile-app h1,#mobile-app h2,#mobile-app h3,#mobile-app [role=combobox],#game-menu button')].filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&!n.closest('[hidden]')).map(n=>n.textContent.trim()).filter(Boolean);
    const foreign=language==='en'?/[àâçèéêîôùûœ]|(?<!\p{L})(?:choisis|touche|retour|aucun|aucune|fermer|niveau|recruter|bâtiment|joueur|héros|évolution)(?!\p{L})/iu:/(?<!\p{L})(?:your|choose|settings|back|close|confirm|cancel|available|upgrade|recruit|building|spell|turn)(?!\p{L})/iu;
    return{labels,foreign:labels.filter(text=>foreign.test(text)),unsettled:labels.filter(text=>translate(text,language)!==text),frames:await new Promise(resolve=>{let frames=0;const tick=()=>++frames===4?resolve(frames):requestAnimationFrame(tick);requestAnimationFrame(tick);})};
   },language);
   report.samples.push({case:entry[0],language,viewport,...sample});
   assert.equal(sample.frames,4);
   await page.screenshot({path:path.join(out,entry[0]+'-'+language+'-'+viewport.width+'.png')});
   if(entry[0]==='mithril')await page.locator('[data-mithril-close]').tap();
   if(entry[0]==='builder')await page.locator('[data-builder-close]').tap();
  }
 }
 const findings=report.samples.flatMap(sample=>[...sample.unsettled,...sample.foreign].map(text=>({case:sample.case,language:sample.language,width:sample.viewport.width,text})));
 assert.deepEqual(findings,[],'Every visible control finishes translation and uses the selected language');
 assert.deepEqual(report.errors,[]);console.log('PASS',report.samples.length,'screen/language/orientation cases; translated controls and responsive frames');
}catch(error){report.failure=error.message;if(page)await page.screenshot({path:path.join(out,'failure.png')});throw error;}
finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser.close();}
