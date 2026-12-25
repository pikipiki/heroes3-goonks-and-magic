import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import {chromium,webkit} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';

for(const [kind,launcher] of Object.entries({chromium,webkit})){
 const browser=await launcher.launch(kind==='webkit'?{executablePath:process.env.WEBKIT_PATH}:{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/web/**',route=>{
   const file=findBrowserModuleFile(process.cwd(),'web/'+new URL(route.request().url()).pathname.split('/web/')[1]);
   return fs.existsSync(file)?route.fulfill({path:file}):route.abort();
  });
  await page.route('**/build-direct-test?mobile=1',route=>route.fulfill({contentType:'text/html',body:`<!doctype html>
   <meta name=viewport content="width=device-width,initial-scale=1">
   <link rel=stylesheet href=/web/mobile.css><link rel=stylesheet href=/web/h3-theme.css><link rel=stylesheet href=/web/mobile-upgrade.css>
   <canvas id=canvas width=800 height=600></canvas>
   <script>window.calls=[];Module={_vcmiMobileEnable(){},_vcmiMobileCommand(...a){calls.push(a)}};</script>
   <script type=module src=/web/mobile.mjs></script>`}));
  await (await import('./silent-audio.mjs')).silenceTestAudio(page);await page.goto('http://127.0.0.1:8783/build-direct-test?mobile=1');
  await page.waitForSelector('#mobile-app');
  const button=ui=>page.locator('[data-ui="'+ui+'"]:visible').first();
  const card=id=>page.locator('.mobile-sheet:not([hidden]) [data-building-id="'+id+'"]');
  const tab=name=>page.locator('[data-building-tab="'+name+'"]');
  const buildingBack=page.locator('button[data-building-back]:visible');
  const closeBuilding=page.locator('.mobile-sheet [data-ui="close-sheet"]:visible');
  const commands=()=>page.evaluate(()=>calls.map(args=>args.slice(0,2)));
  const waitForBuiltBuilding=buildingId=>page.waitForFunction(expectedId=>{
   if(window.goonkMobileState?.buildings?.some(building=>building.id===expectedId&&building.built))return true;
   window.sendBuild();
   return false;
  },buildingId);
  const returnFromInspection=async()=>{
   await page.evaluate(()=>dispatchEvent(new CustomEvent('goonk-state',{detail:{...buildState,mode:'dialog'}})));
   await page.waitForFunction(()=>goonkMobileState.mode==='dialog');
   await page.evaluate(()=>sendBuild());
   await page.waitForFunction(()=>goonkMobileState.mode==='town');
  };
  for(const faction of ['core:tower','goonk:goonk'])for(const size of [{width:390,height:844},{width:844,height:390}]){
   await page.setViewportSize(size);
   await page.evaluate(faction=>{
    window.calls=[];
    window.buildState={mode:'town',townFaction:faction,townName:'Town',turn:false,armies:[],resources:[30,15,30,15,15,15,20000],buildings:[
     {id:16,key:'core:blacksmith',name:'{Blacksmith}',description:'War machines',built:true,allowed:false,state:4},
     {id:17,key:'core:extraCityHall',name:'{}',description:' ',built:true,allowed:false,state:4},
     {id:18,key:'core:warMachineUpgrade',name:'Blacksmith',description:'Upgraded war machines.',built:true,allowed:false,state:4},
     {id:0,key:'core:mageGuild1',name:'Mage guild',description:'Learn spells',built:false,allowed:true,cost:[0,0,0,0,0,0,2000]},
     {id:5,key:'core:tavern',name:'Tavern',built:false,allowed:false,state:2,cost:[5,0,0,0,0,0,500]},
     {id:31,key:'core:dwellingUpLvl1',name:'{Adv. Goblin Barracks}',description:'Recruit {Hobgoblin Overlords}.',built:false,allowed:false,state:8,cost:[]},
    ]};
    window.sendBuild=()=>dispatchEvent(new CustomEvent('goonk-state',{detail:structuredClone(buildState)}));
    sendBuild();
   },faction);
   await page.waitForFunction(()=>window.goonkMobileState?.mode==='town'&&!goonkMobileState.turn);
   assert.equal(await page.locator('[data-ui=town-buildings]').count(),0);
   if(size.width<size.height){
    assert.equal(await page.locator('[data-town-building="16"]').getAttribute('aria-label'),'Blacksmith');
    await page.locator('[data-town-building="16"]').tap();
    assert.deepEqual(await commands(),[[39,16]],'Direct inspection works during the opponent’s turn');
    await returnFromInspection();
   }
   if(faction==='core:tower'){
    await page.waitForFunction(()=>performance.getEntriesByType('resource').some(entry=>entry.name.endsWith('/tower/structures/mageGuild1.webp')));
   }
   await button('build').tap();
   assert.equal(await tab('unbuilt').getAttribute('aria-pressed'),'true');
   assert.match(await card(0).innerText(),/Mage guild.*Learn new spells/s);
   assert.notEqual(await card(0).locator('.building-card-image').getAttribute('loading'),'lazy');
   assert.equal(await card(31).locator('strong').textContent(),'Adv. Goblin Barracks');
   assert.equal(await card(31).locator('.building-summary').textContent(),'Recruit new creatures');
   assert.match(await card(5).locator('small').textContent(),/Construction forbidden in this town/);
   const beforeDetail=await commands();
   await card(5).tap();
   assert(await page.locator('[data-building-action]').isDisabled());
   assert.deepEqual(await commands(),beforeDetail,'Opening a building never constructs it');
   await buildingBack.tap();
   await tab('built').tap();
   assert.match(await card(16).innerText(),/Blacksmith.*2 variants/s);
   assert.equal(await card(17).count(),0);
   assert.equal(await card(18).count(),0);
   assert.match(await tab('built').innerText(),/Built 1/);
   const image=card(16).locator('img');
   await page.waitForFunction(()=>document.querySelector('[data-building-id="16"] img')?.naturalWidth>0);
   if(faction==='core:tower')assert.match(await image.getAttribute('src'),/tower\/structures\/blacksmith\.webp$/);
   await card(16).tap();
   assert.deepEqual(await page.locator('.building-detail li').allTextContents(),['War machines','Upgraded war machines.']);
   assert.deepEqual(await commands(),beforeDetail);
   await page.locator('[data-building-action]').tap();
   assert.deepEqual((await commands()).at(-1),[39,16]);
   await returnFromInspection();
   await button('build').tap();
   await page.evaluate(()=>{buildState.turn=true;sendBuild();});
   await page.locator('.building-locked [data-ui-accordion-summary]').waitFor();
   assert(await card(31).isHidden());
   const category=page.locator('.building-category-filter [role=combobox]');
   await category.tap();
   await page.locator('[role=option][data-value="Recrutement"]').tap();
   assert(await card(31).isVisible());
   await category.tap();
   await page.getByRole('option',{name:'All',exact:true}).tap();
   await card(0).tap();
   assert.deepEqual((await commands()).at(-1),[39,16]);
   await page.locator('[data-building-action]:enabled').tap();
   assert.deepEqual((await commands()).at(-1),[8,0],'Only the detail action constructs the building');
   assert(await page.locator('[data-building-action]').isDisabled());
   await page.evaluate(()=>{
    Object.assign(buildState.buildings.find(building=>building.id===0),{built:true,allowed:false});
    buildState.openTownHall=true;
    sendBuild();
    delete buildState.openTownHall;
   });
   await page.locator('.mobile-sheet').waitFor({state:'hidden'});
   if(!await button('recruit-heroes').isVisible())await page.locator('.mobile-nav > .ui-overflow-trigger').tap();
   await button('recruit-heroes').tap();
   await page.waitForFunction(()=>document.querySelector('.toast-mobile').textContent==='The tavern is forbidden in this town.');
   assert.deepEqual((await commands()).at(-1),[8,0]);
   console.log('PASS',kind,faction,size.width+'x'+size.height);
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{
   const creature={id:25,key:'',icon:'',name:'Test creature',attack:4,defense:5,damageMin:1,damageMax:3,health:10,speed:4,rank:0,level:0,count:0,built:false,requiredBuildingId:31,requiredBuilding:'Test dwelling',cost:[]};
   window.calls=[];
   Object.assign(buildState,{mode:'fort',turn:true,fortFamilies:[{level:0,count:0,variants:[creature]}],buildings:[
    {id:0,key:'core:mageGuild1',name:'Mage Guild Level 1',built:false,allowed:true,state:7,cost:[]},
    {id:31,key:'core:dwellingLvl1',name:'Test dwelling',built:false,allowed:false,state:8,missingPrerequisites:[0],unlocksCreature:creature,cost:[]},
   ]});
   sendBuild();
  });
  await page.getByRole('button',{name:/^How to unlock/}).tap();
  const buildingTitle=page.locator('.building-detail h3');
  const goal=page.locator('.building-project-head > span');
  assert.equal(await buildingTitle.textContent(),'Test dwelling');
  assert.equal(await goal.textContent(),'Test dwelling');
  assert.match(await page.locator('[data-building-prerequisite]').innerText(),/Mage Guild Level 1/);
  assert.equal(await page.locator('.building-cards').count(),0);
  await page.locator('[data-building-prerequisite]').tap();
  assert.equal(await buildingTitle.textContent(),'Mage Guild Level 1');
  assert.equal(await goal.textContent(),'Test dwelling');
  await buildingBack.tap();
  assert.equal(await buildingTitle.textContent(),'Test dwelling');
  await page.locator('[data-building-prerequisite]').tap();
  await page.locator('[data-building-action]').tap();
  assert.deepEqual((await commands()).at(-1),[8,0]);
  await page.evaluate(()=>{
   Object.assign(buildState.buildings[0],{built:true,allowed:false,state:4});
   Object.assign(buildState.buildings[1],{state:5,missingPrerequisites:[]});
   sendBuild();
  });
  await waitForBuiltBuilding(0);
  await page.getByRole('heading',{name:'Test dwelling',exact:true}).waitFor();
  const steps=page.locator('.building-project [data-ui-accordion-summary]');
  if(await steps.getAttribute('aria-expanded')!=='true')await steps.tap();
  await page.locator('.building-project [data-building-project-step="0"] .MuiStepIcon-root.Mui-completed').waitFor();
  assert(await page.locator('[data-building-action]').isDisabled());
  await closeBuilding.tap();
  await page.locator('.mobile-sheet').waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-family-select="25"]').getAttribute('aria-pressed'),'true');
  await page.evaluate(()=>{
   Object.assign(buildState.buildings[1],{allowed:true,state:7});
   sendBuild();
  });
  await page.getByRole('button',{name:/^How to unlock/}).tap();
  await page.locator('[data-building-action]').tap();
  assert.deepEqual((await commands()).at(-1),[8,31]);
  await page.evaluate(()=>{
   Object.assign(buildState.buildings[1],{built:true,allowed:false,state:4,unlocksCreature:undefined});
   buildState.fortFamilies[0].variants[0].built=true;
   sendBuild();
  });
  await waitForBuiltBuilding(31);
  await closeBuilding.tap();
  await page.locator('.mobile-sheet').waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-family-select="25"]').getAttribute('data-locked'),null);
  assert.deepEqual(errors,[]);
  console.log(`PASS ${kind} fort construction prerequisites and recruitment unlock`);
 }finally{await browser.close();}
}
