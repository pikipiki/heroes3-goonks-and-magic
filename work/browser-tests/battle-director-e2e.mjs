import {chromium,webkit} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
const repo=fileURLToPath(new URL('../..',import.meta.url));
const server=http.createServer((req,res)=>{let file=repo+new URL(req.url,'http://localhost').pathname;try{res.setHeader('Content-Type',file.endsWith('.css')?'text/css':file.endsWith('.mjs')?'text/javascript':'image/png');res.end(fs.readFileSync(file));}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
function paneProblem(boxes){
 const {width,play,mini,detail,unit}=boxes;
 if(!play?.height||!detail?.height||!unit?.height)return 'A battle panel has no space '+JSON.stringify(boxes);
 const startsAt=mini?mini.y+mini.height:play.y,playEnd=play.y+play.height,gap=detail.y-startsAt;
 const aligned=play.width<=width&&(!mini||Math.abs(mini.y-play.y)<=1)&&gap>=-1&&gap<=(mini?2:1)&&Math.abs(detail.y+detail.height-playEnd)<=1;
 const apart=mini?unit.y>=playEnd-1:unit.x>=play.x+play.width-1;
 return aligned&&apart?'':'Battle panes overlap or leave an unused row '+JSON.stringify(boxes);
}
try{for(const kind of ['chromium','webkit']){
 let browser;try{browser=await(kind==='chromium'?chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}):webkit.launch({headless:true,...(process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{})}));}catch(e){throw new Error(kind+': '+e.message);}
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:3});
 await page.addInitScript(()=>localStorage.setItem('heroes-goonk.language','fr'));
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/touchfixture?mobile=1',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css"><link rel="stylesheet" href="/web/mobile-upgrade.css"><output aria-label="Commands"></output><canvas id="canvas" width="1600" height="1200"></canvas><script>window.calls=[];const record=(...a)=>{calls.push(a);document.querySelector("output").textContent="#"+calls.length+" "+JSON.stringify(a);};window.Module={_vcmiMobileEnable(){},_vcmiMobileCommand(...a){record("command",...a);},_vcmiMobilePointer(...a){record("pointer",...a);}};const ctx=document.querySelector("canvas").getContext("2d");ctx.fillStyle="#456734";ctx.fillRect(0,0,1600,1200);</script><script type="module" src="/web/mobile.mjs"></script>'}));
 await (await import('./silent-audio.mjs')).silenceTestAudio(page);await page.goto(origin+'/touchfixture?mobile=1');await page.waitForSelector('#mobile-app');
 await page.evaluate(()=>{const cells=[];for(let r=0;r<11;r++)for(let c=1;c<16;c++)cells.push({hex:r*17+c,x:36+(r%2===0?22:0)+44*c,y:112+42*r,reachable:true});window.dispatchEvent(new CustomEvent('goonk-state',{detail:{mode:'battle',day:1,resources:[20,20,20,20,20,20,100],round:1,canAct:true,activeStack:1,activeUnit:{id:1,name:'Bobope',count:4},focus:{x:102,y:490},battleUnits:[{stackId:1,id:1,name:'Bobope',count:4,x:102,y:490,occupied:[154],enemy:false}],battleCells:cells}}));});
 const view=page.getByRole('button',{name:'Changer la vue du combat'}),nav=page.getByRole('navigation',{name:'Actions du jeu'}),scene=page.getByRole('main'),strategic=page.getByRole('region',{name:'Vue stratégique du combat'});
 let sent=0;
 const expectCommand=async(command,action)=>{await action();sent+=1;await page.getByText('#'+sent+' '+JSON.stringify(command),{exact:true}).waitFor();};
 await expectCommand(['command',15,0,0,0,0,0],()=>view.waitFor());
 const update=patch=>page.evaluate(patch=>window.dispatchEvent(new CustomEvent('goonk-state',{detail:{...goonkMobileState,...patch}})),patch);
 await update({mode:'dialog'});await update({mode:'battle'});await page.waitForTimeout(150);if(await page.locator('#mobile-app').getAttribute('data-battle-layout')!=='dual')throw Error('Spellbook return lost the close view');
 const ally={stackId:1,id:1,name:'Bobope',count:4,x:102,y:490,occupied:[154],enemy:false},enemy={stackId:2,id:2,name:'Adversaire',count:7,x:718,y:196,enemy:true};
 await update({battleUnits:[ally,enemy],battleCamera:{sequence:1,active:true,kind:'move',actor:{...ally,x:300,y:364},path:[{x:102,y:490},{x:300,y:364}],destination:{x:300,y:364}}});await page.waitForTimeout(300);
 if(!(await page.locator('#battle-detail-description').textContent()).includes('Déplacement en cours'))throw Error('Movement follow label');
 await update({battleCamera:{sequence:1,active:false}});
 const area=await scene.boundingBox(),from={x:area.x+area.width*.7,y:area.y+area.height*.75};
 await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(from.x-140,from.y,{steps:8});await page.mouse.up();
 await page.getByText('Exploration manuelle').first().waitFor({state:'attached'});
 if(await page.locator('.battle-follow-action').count())throw Error('Unexpected follow button');
 if(!(await page.locator('#battle-detail-description').textContent()).includes('Exploration manuelle'))throw Error('Manual exploration label');
 await update({canAct:false});
 if(!(await page.locator('#battle-detail-description').textContent()).includes('Exploration manuelle'))throw Error('Repeated snapshot interrupted exploration');
 await page.setViewportSize({width:430,height:740});
 await page.waitForTimeout(200);
 await update({canAct:true,battleUnits:[ally,{...enemy,canShootAt:true}],battleCells:[{x:enemy.x,y:enemy.y,hex:66,reachable:false,actionLabel:'Shoot'}]});
 const field=await strategic.boundingBox(),scale=Math.min(field.width/800,field.height/555);
 await expectCommand(['command',14,4,66,0,0,0],()=>strategic.tap({position:{x:(field.width-800*scale)/2+enemy.x*scale,y:(field.height-555*scale)/2+enemy.y*scale}}));
 await page.getByText('Tir · Adversaire').first().waitFor();
 const currentCells=await page.evaluate(()=>goonkMobileState.battleCells);
 const closePicker=nav.getByRole('button',{name:'Retour',exact:true}),rangedAction=nav.getByRole('button',{name:/Tir sans déplacement/u});
 const openPicker=async()=>{await nav.getByRole('button',{name:'Autres actions'}).tap();await page.getByRole('menuitem',{name:'Cibles'}).tap();};
 await expectCommand(['pointer',enemy.x,enemy.y,0],openPicker);
 await nav.getByRole('button',{name:'Attaquer · 1. Adversaire × 7 ◎ Tir sans déplacement',exact:true}).waitFor();
 await closePicker.tap();await closePicker.waitFor({state:'hidden'});
 for(const offensive of [false,true]){
  const target=offensive?enemy:ally;
  await update({spellTargeting:true,selectedSpell:offensive?'Éclair':'Précision',battleCells:[ally,enemy].map((unit,i)=>({x:unit.x,y:unit.y,hex:i+1,spellTarget:unit.enemy===offensive}))});
  await expectCommand(['pointer',target.x,target.y,0],openPicker);
  await nav.getByRole('button',{name:offensive?'Lancer · 2. Adversaire × 7 ◇ Sort · Ennemi':'Lancer · 1. Bobope × 4 + Sort · Allié',exact:true}).waitFor();
  if(await rangedAction.count())throw Error('Ranged reticle in spell targeting mode');
  await closePicker.tap();await closePicker.waitFor({state:'hidden'});
 }
 await update({spellTargeting:false,battleCells:currentCells});
 await update({battleCamera:{sequence:2,active:true,kind:'attack',actor:enemy,targets:[ally]}});await page.waitForTimeout(300);if(!(await page.locator('#battle-detail-description').textContent()).includes('Bobope'))throw Error('Enemy attack target');
 await update({battleCamera:{sequence:3,active:true,kind:'spell',actor:null,label:'Explosion',targets:[ally,enemy]}});await page.waitForTimeout(900);if(!(await page.locator('#battle-detail-description').textContent()).includes('2 cibles'))throw Error('Area spell targets');
 if(process.env.GOONK_TEST_OUTPUT)await page.screenshot({path:path.join(process.env.GOONK_TEST_OUTPUT,'battle-director-'+kind+'.png')});
 for(const [width,height] of [[320,568],[844,390],[390,844]]){
  const portrait=width<height;
  await page.setViewportSize({width,height});await strategic.waitFor({state:portrait?'visible':'hidden'});await view.waitFor();
  if(await page.locator('.mobile-calendar').isVisible())throw Error('Calendar in combat');
  let problem='';
  for(let attempt=0;attempt<20;attempt++){
   await view.tap({trial:true});
   const mini=portrait?await strategic.boundingBox():null;
   const [play,detail,unit]=await Promise.all([scene,page.getByLabel(/^Créature active/u),page.getByRole('button',{name:'Voir la fiche de Bobope'})].map(target=>target.boundingBox()));
   problem=paneProblem({width,play,mini,detail,unit});
   if(!problem)break;
  }
  if(problem)throw Error(problem);
 }
 await expectCommand(['command',95,1,0],()=>view.tap());
 if(await page.getByRole('button',{name:/^Suivre/u}).count())throw Error('Follow button in whole view');
 if(await page.locator('.mobile-calendar').isVisible())throw Error('Calendar in full battlefield mode');
 await update({mode:'map'});
 await page.locator('.mobile-calendar').waitFor({state:'visible'});
 if(errors.length)throw Error(errors.join(';'));
 console.log(kind,'PASS: moving actor, enemy target, allied/area spells, manual exploration, direct shot, target picker, numbered commands, panes and rotations');
 await browser.close();
}
}finally{server.close();}
