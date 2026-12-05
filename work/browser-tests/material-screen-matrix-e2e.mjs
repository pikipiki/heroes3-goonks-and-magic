import {chromium,webkit,errors as playwrightErrors}from'playwright-core';import fs from'node:fs';import path from'node:path';import assert from'node:assert/strict';import{execFileSync}from'node:child_process';import{screenCases,stateFor}from'./material-screen-cases.mjs';import{finishMatrixTransitions,inspectMaterialPage,loadMatrixFixture}from'./material-audit.mjs';import{silenceTestAudio}from'./silent-audio.mjs';import{assertTownServiceScreen,showTownArmyScreen}from'./town-service-screen-cases.mjs';
const before=process.env.UI_COMPARE_BASELINE==='1',reference=process.env.UI_COMPARE_REF||'7e7633ea31754d40959fa16eceb2ac69b747164f',report={reference,before,samples:[]},reportPrefix=process.env.UI_REPORT_PREFIX||'/tmp/mui-screen-matrix';
const phoneViewports=[{width:320,height:568},{width:360,height:640},{width:430,height:932},{width:568,height:280},{width:716,height:279},{width:844,height:390}];
const tabletViewports=[{width:820,height:1180},{width:1180,height:820}];
const desktopViewports=[{width:1024,height:768},{width:1366,height:768}];
const desktop=process.env.UI_FORMAT==='desktop';
const viewports=desktop?desktopViewports:process.env.UI_FORMAT==='tablet'?tabletViewports:phoneViewports;
const matrixCases=desktop?[['hosted-home',{mode:'menu',day:0},'#game-menu-toggle']]:screenCases;
const fixtureUrl=`http://localhost/matrix?${desktop?'desktop':'mobile'}=1`;
const fixtureSetup=desktop?'<script>window.goonkHostedAlerts={endpoint:"https://hosted.example.test",publicKey:"AA"};</script>':'<script type=module src=/web/mobile.mjs></script>';
const stableMenu=process.env.UI_STABLE_MENU_CAPTURE==='1';
for(const[kind,engine]of Object.entries({chromium,webkit})){
 if(process.env.UI_ENGINE&&process.env.UI_ENGINE!==kind)continue;const browser=await engine.launch({headless:true});try{
 const p=await browser.newPage({hasTouch:!desktop}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);await silenceTestAudio(p);
 if(stableMenu){
  await p.addInitScript(()=>{
   window.addEventListener('goonk-autosave-status',event=>{
    if(event.detail?.matrixCapture!==true)event.stopImmediatePropagation();
   },true);
  });
 }
 await p.route('**/web/**',route=>{const file=path.resolve('web',new URL(route.request().url()).pathname.split('/web/')[1]);if(before&&/\.(mjs|css)$/.test(file)){try{return route.fulfill({body:execFileSync('git',['show',reference+':'+path.relative(process.cwd(),file)],{stdio:'pipe'}),contentType:file.endsWith('.css')?'text/css':'text/javascript'});}catch{}}return fs.existsSync(file)?route.fulfill({path:file}):route.abort();});
 await p.route('**/opfs-worker.js',route=>route.fulfill({contentType:'text/javascript',body:'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};'}));
 await p.route(fixtureUrl,route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">${['mobile','battle-result','loading','game-menu','h3-theme','session-recovery','mobile-upgrade','marketplace','online-login','online-lobby'].map(name=>'<link rel=stylesheet href=/web/'+name+'.css>').join('')}<canvas id=canvas width=800 height=600></canvas><script>window.calls=[];Module={_vcmiOnlineRoomAction(){},_vcmiMobileEnable(){},_vcmiMobileCommand(...args){calls.push(args)},_vcmiMobilePointer(){}};</script>${fixtureSetup}<script type=module src=/web/game-menu.mjs></script>`}));
 for(const language of(process.env.UI_LANGUAGE?[process.env.UI_LANGUAGE]:['fr','en']))for(const viewport of viewports){
 if(process.env.UI_SIZE&&Number(process.env.UI_SIZE)!==viewport.width)continue;
 await p.setViewportSize(viewport);
 await loadMatrixFixture(p,fixtureUrl,language);
 for(const entry of matrixCases.filter(entry=>!process.env.UI_CASES||process.env.UI_CASES.split(',').includes(entry[0]))){
  const isolatedWeeklyRoster=stableMenu&&entry[0].startsWith('weekly-roster-');
  if(isolatedWeeklyRoster){await p.emulateMedia({reducedMotion:'reduce'});await loadMatrixFixture(p,fixtureUrl,language);}
  if(entry[0].startsWith('town-army-')){const close=p.locator('.mobile-sheet [data-ui=close-sheet]:visible');if(await close.count())await close.tap();}
  await p.evaluate(({state,reset})=>{for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();if(reset)dispatchEvent(new CustomEvent('goonk-state',{detail:{mode:'map'}}));dispatchEvent(new CustomEvent('goonk-state',{detail:state}));},{state:stateFor(entry),reset:stateFor(entry).dialogKind==='commander'||entry[0].startsWith('hero-worn')});await p.waitForTimeout(120);
  const scenarioFailures=[];
  try{
   for(const selector of entry.slice(2)){
    const target=p.locator(selector);
    if(await target.count()&&!await target.isVisible()){
     if(selector==='button[data-mithril-open]'){
      await p.locator('.mobile-nav>.ui-overflow-trigger').tap({timeout:3000});
     }else if(selector.startsWith('[data-hero-tab')){
      const sectionSelect=p.locator('.hero-bag-tabs .MuiSelect-select');
      if(await sectionSelect.isVisible()){
       const sectionValue=await target.getAttribute('data-hero-tab');
       const heroSheet=p.locator('.hero-equipment-page');
       if(['army','worn'].includes(sectionValue)&&await heroSheet.getAttribute('data-inventory')===sectionValue){
        await sectionSelect.tap({timeout:3000});
        await p.locator('.MuiMenuItem-root[data-value="skills"]').tap({timeout:3000});
       }
       await sectionSelect.tap({timeout:3000});
       await p.locator(`.MuiMenuItem-root[data-value="${sectionValue}"]`).tap({timeout:3000});
       continue;
      }
      const trigger=p.locator('.mobile-top>[data-ui-hero-tabs]');
      if(await trigger.isVisible()){
       await trigger.tap();
       await p.locator('[data-ui-hero-tab="'+await target.getAttribute('data-hero-tab')+'"]').tap();
       continue;
      }
      await p.locator('.hero-bag-tabs>.ui-overflow-trigger').tap();
     }
    }
    if(await target.count()&&await target.isVisible()){
     if(desktop)await target.click();
     else await target.tap();
     await p.evaluate(state=>dispatchEvent(new CustomEvent('goonk-state',{detail:state})),stateFor(entry));
     await p.waitForTimeout(50);
    }
   }
   if(stableMenu)await assertTownServiceScreen(p,entry[0]);
   await showTownArmyScreen(p,entry[0]);
   if(entry[0]==='hosted-home'){
    const hostedAction=p.locator('#game-menu [data-menu=hosted-match]');
    await hostedAction.waitFor({state:'visible'});
    assert.equal(await hostedAction.getAttribute('data-mui-component'),'Button');
    assert.equal(await hostedAction.textContent(),language==='fr'?'Multijoueur sur serveur dédié':'Multiplayer on a dedicated server');
   }
   if(!before&&entry[0]==='spellbook-readonly'){
    const inspection=p.locator('.mobile-spellbook[data-read-only=true]');
    assert.equal(await inspection.locator(':scope>footer').count(),0,'Inspection omits the cast dock');
    assert(await inspection.locator('.spell-inspection-note').isVisible(),'The inspection notice stays visible');
   }
   if(!before&&(entry[0]==='creature'||entry[0]==='creature-upgrades')){
    const preview=p.locator('.creature-presentation .creature-stage canvas:visible');
    const heightHistory=await preview.evaluate(async canvas=>{
     await document.fonts.ready;
     const heights=[];
     for(let frame=0;frame<30;frame+=1){
      await new Promise(resolve=>requestAnimationFrame(resolve));
      heights.push(canvas.getBoundingClientRect().height);
     }
     return heights;
    });
    assert(Math.max(...heightHistory)-Math.min(...heightHistory)<=2,
     'Painting must preserve creature preview height '+JSON.stringify({kind,language,viewport,heightHistory}));
   }
   if(!before&&entry[0].startsWith('hero-army-')){
    assert(await p.locator('.mobile-calendar').isDisabled(),'Hero calendar is visible but never opens another modal');if(viewport.width<viewport.height)assert(await p.locator('.mobile-calendar').isVisible(),'Hero calendar stays visible');
    const bounds=await p.evaluate(()=>{
     const rect=n=>n?.getBoundingClientRect().toJSON(),panel=document.querySelector('.hero-equipment-page');
     return {details:rect(panel.querySelector('.hero-army-dock-tools>button:not(.ui-overflow-trigger):not([hidden])')||panel.querySelector('[data-hero-army-details]')),more:rect(panel.querySelector('.hero-army-dock-tools>.ui-overflow-trigger')),split:rect(panel.querySelector('.hero-army-split-toggle')),head:rect(panel.querySelector('.hero-card-head')),chrome:rect(panel.querySelector('.ui-modal-rail-chrome:not([hidden])')||document.querySelector('.mobile-top')),commander:rect(panel.querySelector('[data-ui-hero-commander]:not([hidden])')||panel.querySelector('[data-hero-commander]')),tabs:rect(panel.querySelector('.hero-bag-tabs .MuiSelect-select')||document.querySelector('.mobile-top>[data-ui-hero-tabs]:not([hidden])')||panel.querySelector('.hero-bag-tabs>.ui-overflow-trigger')||panel.querySelector('[data-hero-tab=army]')),labels:[...panel.querySelectorAll('.hero-primary dt')].map(n=>({width:n.getBoundingClientRect().width,cell:n.parentElement.getBoundingClientRect().width}))};
    });
    assert.equal(bounds.details.height,bounds.more.height,'Details and More share a height');assert(Math.abs(bounds.details.width-bounds.more.width)<1,'Details and More share a width');
    assert(bounds.split.right<=bounds.details.left||bounds.split.bottom<=bounds.details.top,'Split label never overlaps Details');if(viewport.width>viewport.height)assert(bounds.head.top>=bounds.chrome.bottom-1,'Hero header reserves kingdom chrome');
    assert.equal(bounds.commander.height,bounds.tabs.height,'Commander and army navigation share a height');
    assert(bounds.labels.every(n=>n.width<=n.cell),'Primary stat labels fit their cells');
   }
   if(!before&&entry[0]==='recruit'){
    const recruitment=p.locator('.recruitment-view');
    const [stage,quantity,actions]=await Promise.all([
     recruitment.locator('.creature-stage canvas').boundingBox(),
     recruitment.locator('#recruit-number').boundingBox(),
     recruitment.locator('.ui-recruit-actions').boundingBox(),
    ]);
    assert(stage&&quantity&&actions,'Recruitment art and purchase controls are visible');
    assert(quantity.width>=48&&quantity.height>=48,'The quantity field has a complete touch target');
    assert(quantity.y+quantity.height<=actions.y+1,'The field sits above the purchase actions');
    assert(stage.width>=124&&stage.height>=128,'The animated portrait has room to paint');
    const thumbnails=await recruitment.locator('.recruit-variants .unit-portrait').evaluateAll(nodes=>nodes.map(node=>{
     const artwork=node.getBoundingClientRect();
     const button=node.closest('button');
     const tile=button.getBoundingClientRect();
     return {artwork:artwork.toJSON(),tile:tile.toJSON(),fit:getComputedStyle(node).objectFit};
    }));
    assert.equal(thumbnails.length,3,'Every available evolution has a portrait');
    for(const {artwork,tile,fit} of thumbnails){
     assert(artwork.width>=40&&Math.abs(artwork.width-artwork.height)<=1&&fit==='contain','Evolution portraits use a square surface with room to paint');
     assert(artwork.left>=tile.left-1&&artwork.right<=tile.right+1&&artwork.top>=tile.top-1&&artwork.bottom<=tile.bottom+1,`Portraits fit their own controls (${JSON.stringify({artwork,tile})})`);
    }
   }
   if(!before&&entry[0]==='recruit-single'){
    const recruitment=p.locator('.recruitment-view');
    const [stage,facts,description,quantity,actions]=await Promise.all([
     recruitment.locator('.creature-stage canvas').boundingBox(),
     recruitment.locator('.creature-facts').boundingBox(),
     recruitment.locator('.recruit-description').boundingBox(),
     recruitment.locator('#recruit-number').boundingBox(),
     recruitment.locator('.ui-recruit-actions').boundingBox(),
    ]);
    assert(stage&&facts&&description&&quantity&&actions,'The solitary creature and purchase controls remain visible');
    assert(quantity.width>=48&&quantity.height>=48&&quantity.y+quantity.height<=actions.y+1,'Quantity remains touchable above the purchase actions');
    if(viewport.width>viewport.height){
     assert(stage.x+stage.width<=facts.x+1&&facts.x+facts.width<=description.x+1,'The artwork, facts and description keep distinct columns');
     assert(stage.height>=description.height-2,'The portrait uses the full height of its landscape column');
    }
    assert.equal(await recruitment.locator('.recruit-variants,.creature-facts h3').count(),0,'Unneeded choices and name are absent');
   }
   if(!before&&['creature','creature-upgrades'].includes(entry[0])&&viewport.width>viewport.height){
    const overview=p.locator('.ui-creature-overview');
    const [frame,stage,facts,narrative]=await Promise.all([
     overview.boundingBox(),
     overview.locator('.creature-stage canvas').boundingBox(),
     overview.locator('.creature-facts').boundingBox(),
     overview.locator('.creature-narrative').boundingBox(),
    ]);
    assert(frame&&stage&&facts&&narrative,'Creature artwork and details are visible');
    assert(stage.x+stage.width<=facts.x+1,'The animated portrait sits beside the stats');
    assert(narrative.y>=facts.y+facts.height-1,'The stats sit above the scrollable description');
    assert(stage.height>=frame.height-18,'The landscape portrait uses the full height of its column');
    if(viewport.width>=844)assert(stage.width>=320,'Landscape restores the reference width of the creature portrait');
   }
   if(!before&&entry[0]==='commander'){
    const panel=p.locator('.dialog-presentation[data-kind=commander]'),preview=panel.locator('.commander-preview'),image=await preview.boundingBox(),description=panel.locator('.dialog-choice-description'),descBox=await description.boundingBox(),panelBox=await panel.boundingBox();
    assert(image&&descBox&&panelBox,'Commander artwork and description are visible');
    assert(image.y>=panelBox.y&&image.y+image.height<=panelBox.y+panelBox.height,'Commander artwork stays entirely visible');
    const skillPicker=panel.locator('.commander-choice-field .MuiSelect-select');
    if(!await skillPicker.isVisible()){
     const skills=await panel.locator('.dialog-choice').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect(),i=n.querySelector('canvas').getBoundingClientRect(),t=n.querySelector('strong').getBoundingClientRect();return {height:b.height,icon:i.width,fits:t.left>=b.left&&t.right<=b.right+1&&t.top>=b.top&&t.bottom<=b.bottom+1};}));
     assert(skills.every(s=>(viewport.width>viewport.height||s.height<=60)&&s.icon===32&&s.fits),'Larger skill icons preserve compact cases and fully contained labels');
    }
    const actions=await Promise.all(['[data-commander-tree]','[data-dialog-classic]'].map(selector=>panel.locator('footer>'+selector).boundingBox()));
    assert(actions.every(Boolean),'Tree and classic actions are both visible');
    if(viewport.width>viewport.height){
     assert(Math.abs(actions[0].x-actions[1].x)<1&&actions[0].y+actions[0].height<=actions[1].y+1,'Commander landscape rail stacks Tree then classic actions');
    }else{
     assert(actions.every(b=>b.y===actions[0].y&&b.height===actions[0].height),'Commander actions occupy one aligned row');assert(actions[0].x<actions[1].x,'Tree then classic action order');
    }
    assert(await panel.locator('[data-dialog-confirm]').isHidden(),'Cross is the only visible exit');
    await description.evaluate(n=>n.scrollTop=n.scrollHeight);assert.equal((await preview.boundingBox())?.y,image.y,'Reading long skill text never hides the commander');
    if(await skillPicker.isVisible()){
     await skillPicker.tap({timeout:3000});
     await p.locator('.MuiMenuItem-root[data-value="1"]').tap({timeout:3000});
    }else{
     await panel.locator('[data-dialog-info="1"]').tap();assert.equal(await panel.locator('[data-dialog-info="1"]').getAttribute('aria-pressed'),'true');
    }
    assert(/^(Defense|Défense)/.test(await description.innerText()),'Skill selector changes the visible description');
   }
   if(!before&&entry[0]==='commander-tree'){
    const panel=p.locator('.dialog-presentation[data-tree=true]');assert(await panel.isVisible());assert(await panel.locator('[data-dialog-confirm]').isHidden(),'Tree has no duplicate Return');
    if(viewport.width>viewport.height){
     const header=await panel.locator('header').boundingBox(),tree=await panel.locator('.commander-tree').boundingBox();assert(header&&tree,'Commander tree and header are visible');assert(header.x>=tree.x+tree.width,'Shared modal title and cross occupy the right rail');assert(header.width<=Math.max(292,viewport.width/3)&&tree.width>=260,'Tree rail keeps space for the specialization tree');
     const title=await panel.locator('header h2').boundingBox(),railClose=panel.locator('.ui-modal-rail-chrome [data-ui-rail-close]:not([hidden])'),close=await (await railClose.count()?railClose:panel.locator('header button')).boundingBox();
     assert(title&&close,'Commander tree title and close control are visible');assert(title.y>=close.y+close.height-1||title.x+title.width<=close.x+1,'Compact title and close never overlap');assert.equal(close.height,48,'Close retains its full touch target');
    }
   }
   if(!before&&entry[0].startsWith('hero-worn')){
    if(viewport.width>viewport.height){
     const railChrome=p.locator('.ui-modal-rail-chrome:not([hidden])');
     const close=await ((await railChrome.count())?railChrome.locator('[data-ui-rail-close]:not([hidden])'):p.locator('.mobile-top [data-ui-rail-close]:not([hidden])')).boundingBox();
     const resources=await ((await railChrome.count())?railChrome.locator('>.ui-purchase-resources'):p.locator('.mobile-top>.mobile-resources:not([hidden])')).boundingBox();
     assert(close&&resources&&Math.abs((close.y+close.height/2)-(resources.y+resources.height/2))<4,'Hero cross shares the kingdom Resources row');
    }

    const inventory=await p.locator('.hero-equipment-grid').boundingBox(),slots=await p.locator('.hero-equipment-grid [data-hero-slot]').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect(),label=n.querySelector('small').getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height,labelFits:label.left>=b.left&&label.right<=b.right+1&&label.top>=b.top&&label.bottom<=b.bottom+1};}));
    assert(inventory,'Equipment slots have a visible container');
    const artwork=await p.locator('.hero-equipment-grid [data-hero-slot]>canvas').evaluateAll(nodes=>nodes.map(n=>{const a=n.getBoundingClientRect(),b=n.parentElement.getBoundingClientRect(),label=n.parentElement.querySelector('small').getBoundingClientRect();return {width:a.width,height:a.height,fits:a.left>=b.left&&a.right<=b.right+1&&a.top>=label.bottom-1&&a.bottom<=b.bottom+1};}));assert(artwork.every(a=>a.width>=24&&a.height>=24&&a.fits),'Item artwork fills its reserved area without covering captions '+JSON.stringify({kind,language,viewport,artwork}));
    assert.equal(slots.length,19);assert(slots.every(b=>b.width>=48&&b.height>=48&&b.x>=inventory.x&&b.y>=inventory.y&&b.right<=inventory.x+inventory.width+1&&b.bottom<=inventory.y+inventory.height+1&&b.labelFits),'All 19 reference equipment slots and captions remain visible '+JSON.stringify({kind,language,viewport,inventory,slots}));
   }
   if(!before&&entry[0]==='hero-catapult'){
    const detail=p.locator('.hero-artifact-detail'),description=detail.locator('.hero-artifact-description'),heading=await detail.locator('h3').boundingBox(),box=await detail.boundingBox();assert(heading&&box&&heading.y>=box.y&&heading.y+heading.height<=box.y+box.height,'Selected artifact heading is visible and never clips');
    assert(await description.isVisible());
    const scrollLayout=await description.evaluate(node=>{
     const {clientHeight,scrollHeight}=node;
     node.scrollTop=scrollHeight;
     const scrolls=node.scrollTop>=scrollHeight-clientHeight-1;
     node.scrollTop=0;
     return {clientHeight,scrollHeight,scrolls,overflow:getComputedStyle(node).overflowY};
    });
    assert(scrollLayout.clientHeight>=16&&scrollLayout.overflow==='auto'&&scrollLayout.scrolls,'The war-machine description scrolls in its own panel when needed');
    if(viewports===phoneViewports)assert(scrollLayout.scrollHeight>scrollLayout.clientHeight,'The long war-machine fixture exceeds the phone panel height');
    if(viewport.width>viewport.height){const panel=await p.locator('.hero-equipment-page').boundingBox();assert(panel&&Math.abs(box.y+box.height-panel.y-panel.height)<=6,'Description consumes all remaining landscape height');}
   }
  }catch(error){
   if(error instanceof assert.AssertionError){
    scenarioFailures.push({rule:'scenario-assertion',target:entry[0],detail:error.message});
   }else if(error instanceof playwrightErrors.TimeoutError){
    scenarioFailures.push({rule:'scenario-interaction',target:entry[0],detail:error.message});
   }else{
    throw error;
   }
  }
  const freezeArmyGlow=stableMenu&&['hero-army-selected','hero-army-split'].includes(entry[0]);
  if(freezeArmyGlow)await p.emulateMedia({reducedMotion:'reduce'});
  if(stableMenu){
   if(entry[0]==='tavern')await p.locator('.mobile-tavern').waitFor({state:'visible'});
   if(entry[0].startsWith('spellbook-'))await p.locator('.mobile-spellbook').waitFor({state:'visible'});
   if(entry[0]==='exchange')await p.locator('.hero-exchange-page').waitFor({state:'visible'});
   if(entry[0]==='hall')await p.locator('.hall-layout').waitFor({state:'visible'});
   if(entry[0]==='mage-guild')await p.locator('.mobile-mage-guild').waitFor({state:'visible'});
   if(entry[0]==='blacksmith')await p.locator('.town-service[data-kind=blacksmith]').waitFor({state:'visible'});
   const activeHeading=p.locator('.MuiModal-root:not([aria-hidden="true"]) [role="dialog"] h2:visible').last();
   const hasActiveHeading=await activeHeading.count()>0;
   const resetSpellbookScroll=hasActiveHeading&&entry[0].startsWith('spellbook-');
   if(hasActiveHeading){
    await activeHeading.evaluate(heading=>{heading.tabIndex=-1;});
    if(resetSpellbookScroll){
     const headingBox=await activeHeading.boundingBox();
     assert(headingBox,'The active spellbook title must be visible');
     await p.mouse.click(headingBox.x+headingBox.width/2,headingBox.y+headingBox.height/2);
    }else await activeHeading.click();
    await activeHeading.evaluate(heading=>heading.focus({preventScroll:true}));
   }
   await p.mouse.move(0,0);
   await finishMatrixTransitions(p,entry[0]);
   await p.evaluate(async ({focusedHeading,resetSpellbookScroll})=>{
    const detail={phase:'waiting',pending:false,interval:10000,matrixCapture:true};
    window.dispatchEvent(new CustomEvent('goonk-autosave-status',{detail}));
    await document.fonts.ready;
    if(!focusedHeading)document.activeElement?.blur();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(resetSpellbookScroll){
     window.scrollTo(0,0);
     for(const viewportRoot of document.querySelectorAll('#mobile-viewport,#mobile-app'))viewportRoot.scrollTo(0,0);
     await new Promise(resolve=>requestAnimationFrame(resolve));
    }
   },{focusedHeading:hasActiveHeading,resetSpellbookScroll});
  }
  const geometry=await p.evaluate(()=>[...document.querySelectorAll('#mobile-app canvas,#mobile-app .creature-stage,#mobile-app .featured-visual,#mobile-app .hall-form img,#mobile-app .hero-portrait')].filter(n=>n.getBoundingClientRect().width&&n.getBoundingClientRect().height&&!n.closest('[hidden]')).map(n=>{const r=n.getBoundingClientRect();return {tag:n.tagName,key:n.className?.baseVal??n.className,x:r.x,y:r.y,width:r.width,height:r.height};}));
  const sample=before?{failures:[]}:await inspectMaterialPage(p);
  if(process.env.UI_CAPTURE_ALL==='1'||language==='fr'&&[320,568,716].includes(viewport.width)){const dir=process.env.UI_CAPTURE_DIR||'/tmp';fs.mkdirSync(dir,{recursive:true});await p.screenshot({animations:'disabled',path:`${dir}/matrix-${before?'before':'after'}-${kind}-${entry[0]}-${language}-${viewport.width}.png`});}
  if(freezeArmyGlow||isolatedWeeklyRoster)await p.emulateMedia({reducedMotion:'no-preference'});
  assert.deepEqual(errors,[],entry[0]+' console errors');
  if(!before&&entry[0]==='hero-army-split'&&viewport.width>viewport.height&&viewport.height<=320){
   try{
    await p.locator('#hero-army-split-num').waitFor({state:'visible'});
    await p.locator('.hero-bag-tabs .MuiSelect-select').tap();
    await p.locator('.MuiMenuItem-root[data-value="skills"]').tap();
    await p.locator('.hero-equipment-page[data-inventory="skills"]').waitFor({state:'visible'});
   }catch(error){
    if(!(error instanceof playwrightErrors.TimeoutError))throw error;
    scenarioFailures.push({rule:'scenario-interaction',target:'hero split navigation',detail:error.message});
   }
  }
  for(const [caseName,closeSelector] of [['mithril','[data-mithril-close]'],['builder','[data-builder-close]']]){
   if(entry[0]!==caseName)continue;
   const closeButton=p.locator(closeSelector);
   try{
    await closeButton.tap();
   }catch(error){
    if(!(error instanceof playwrightErrors.TimeoutError))throw error;
    scenarioFailures.push({rule:'scenario-interaction',target:closeSelector,detail:error.message});
   }
  }
  sample.failures.push(...scenarioFailures);
  report.samples.push({engine:kind,language,viewport,case:entry[0],...sample,visualGeometry:geometry});
 }
 }
 console.log('Captured',kind,before?'before comparison':'real screen matrix',report.samples.filter(s=>s.engine===kind).length,'screen/language/viewport cases');
 }finally{await browser.close();fs.writeFileSync(reportPrefix+'-'+(before?'before':'after')+'.json',JSON.stringify(report,null,2));}
}
const failures=report.samples.flatMap(sample=>(sample.failures||[]).map(f=>({case:sample.case,engine:sample.engine,language:sample.language,viewport:sample.viewport,...f})));fs.writeFileSync(reportPrefix+'-findings-'+(before?'before':'after')+'.json',JSON.stringify(failures,null,2));console.log('Findings',failures.length);if(failures.length)process.exitCode=1;
