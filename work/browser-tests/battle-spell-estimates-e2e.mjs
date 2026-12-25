import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import {chromium,webkit} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const out=process.env.REVIEW_OUTPUT||'/tmp/goonk-spell-estimates';fs.mkdirSync(out,{recursive:true});
for(const [name,engine] of Object.entries({chromium,webkit})){
 const browser=await engine.launch({headless:true});try{
  const page=await browser.newPage({hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/web/**',r=>{const file=findBrowserModuleFile(process.cwd(),'web/'+new URL(r.request().url()).pathname.split('/web/')[1]);return fs.existsSync(file)?r.fulfill({path:file}):r.abort();});
  await page.route('**/loss-layout',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=/web/ui/material-components.css><style>html,body{margin:0;width:100%;height:100%;background:#20180e}canvas{display:block;width:100%;height:100%}</style><canvas id=field></canvas>'}));
  await page.goto('http://localhost/loss-layout');
  for(const language of ['fr','en'])for(const [width,height] of [[320,260],[320,350],[360,350],[430,674],[568,230],[640,360],[716,279],[932,430]])for(const vertical of [false,true]){
   await page.setViewportSize({width,height});
   const result=await page.evaluate(async({width,height,language,vertical})=>{
    const {setLanguage}=await import('/web/i18n.mjs');setLanguage(language);
    const {paintEnemyLosses,overlaps,enemyLossDescription}=await import('/web/ui/battle-losses.mjs');
    const {setBattleLossEstimates}=await import('/web/battle-preferences.mjs');
    const {verticalBattleGeometry}=await import('/web/battle-vertical.mjs');
    setBattleLossEstimates(true);
    const canvas=document.querySelector('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');
    const scale=Math.min(width/800,height/555),geometry=vertical?verticalBattleGeometry(width,height):{project:p=>({x:p.x*scale,y:p.y*scale}),scale};
    const layout={...geometry,x:0,y:0,dx:0,dy:0,w:width/geometry.scale,h:height/geometry.scale};
    const units=Array.from({length:16},(_,i)=>({stackId:i+1,id:i,count:42,name:i===7?'Commander':(language==='fr'?'Créature':'Creature')+' '+i,x:268+(i%4)*44+(Math.floor(i/4)%2)*22,y:205+Math.floor(i/4)*42,enemy:i%2===1||i===14,canMeleeAt:true,spellEstimate:{spellId:15,unitsDelta:i%2===1||i===14?-2:i===0?0:3,hpDelta:i%2===1||i===14?-20:12}}));
    const state={mode:'battle',round:1,canAct:true,spellTargeting:true,selectedSpellId:15,selectedSpell:'Native spell',activeStack:1,activeUnit:{...units[0],controlled:true},battleUnits:units};
    const blocked=units.map(unit=>{const p=layout.project(unit),s=layout.scale;return{stackId:unit.stackId,kind:'sprite',x:p.x-28*s,y:p.y-62*s,w:65*s,h:85*s};});
    const counters=units.map(unit=>{const p=layout.project(unit);return{stackId:unit.stackId,kind:'count',x:p.x-15*layout.scale,y:p.y+layout.scale,w:30*layout.scale,h:13*layout.scale};});
    ctx.fillStyle='#33452a';ctx.fillRect(0,0,width,height);
    blocked.forEach((box,i)=>{ctx.fillStyle=units[i].enemy?'#772b24':'#294d67';ctx.fillRect(box.x,box.y,box.w,box.h);});
    counters.forEach(box=>{ctx.fillStyle='#1b1826';ctx.fillRect(box.x,box.y,box.w,box.h);});
    const placed=paintEnemyLosses(ctx,state,layout,{occlusion:[...blocked,...counters]});
    const expected=units.length;
    const covered=placed.some(box=>counters.some(obstacle=>overlaps(box,obstacle,0)));
    const temporal=Array.from({length:8},(_,frame)=>paintEnemyLosses(ctx,state,layout,{occlusion:[...blocked.map(b=>({...b,x:b.x+(frame%3),w:b.w+(frame%2)})),...counters].reverse(),counters})).every(frame=>frame.every(r=>{const old=placed.find(o=>o.unit.stackId===r.unit.stackId);return old&&old.x===r.x&&old.y===r.y&&old.side===r.side;}));
    const stable=JSON.stringify(paintEnemyLosses(ctx,state,layout,{occlusion:[...blocked,...counters]}))===JSON.stringify(placed);
    const begin=performance.now();for(let i=0;i<100;i++)paintEnemyLosses(ctx,state,layout,{occlusion:[...blocked,...counters]});const cachedFrameMs=(performance.now()-begin)/100;
    const description=enemyLossDescription(state);
    setBattleLossEstimates(false);const disabled=paintEnemyLosses(ctx,state,layout,{occlusion:[...blocked,...counters]}).length;
    setBattleLossEstimates(true);
    return{expected,painted:placed.length,covered,stable,temporal,disabled,cachedFrameMs,description};
   },{width,height,language,vertical});
   assert.equal(result.painted,result.expected,'Every adjacent allied and enemy spell target has its own label '+JSON.stringify({name,width,height,vertical,result}));
   assert.equal(result.covered,false);assert(result.stable);assert(result.temporal);assert.equal(result.disabled,0);assert(result.cachedFrameMs<10,'Cached annotations remain inexpensive');
   assert.match(result.description,language==='fr'?/Effet du sort/:/Estimated spell/);
   await page.screenshot({path:`${out}/${name}-${language}-${width}x${height}-${vertical?'vertical':'classic'}.png`});
  }
  assert.deepEqual(errors,[]);console.log('PASS',name,'32 dense mixed-army spell cases, all losses and gains visible, no counter/estimate overlap, animation-stable attachment and instant preference toggle');
 }finally{await browser.close();}
}
