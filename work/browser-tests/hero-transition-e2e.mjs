import assert from'node:assert/strict';import{forEachBrowser,openEngineBridge}from'./engine-bridge-fixture.mjs';
await forEachBrowser(async({name:kind,browser})=>{const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
const bridge=await openEngineBridge(p,{styles:['mobile.css','h3-theme.css','mobile-upgrade.css'],modules:['/web/mobile.mjs']}),{errors}=bridge;
await p.evaluate(()=>{const atlas=document.createElement('canvas');atlas.width=768;atlas.height=96;atlas.getContext('2d').fillStyle='red';atlas.getContext('2d').fillRect(0,0,768,96);window.goonkArtifactAtlas=atlas;window.goonkArtifactIds=new Map([[1,0]]);window.heroTest={mode:'hero',turn:true,heroName:'Assis',heroId:1,resources:[1,2,3,4,5,6,200],day:19,heroWindow:{owned:true,name:'Assis',className:'Heretic',level:3,mana:3,manaLimit:10,primarySkills:[3,1,3,1],portrait:{x:0,y:0,w:58,h:64},slots:Array.from({length:19},(_,slot)=>({slot,...(slot===17?{name:'Spell Book',icon:1,movable:false}:slot===2?{name:'Amulet',icon:1,description:'Increases the hero’s primary skills.',movable:true}:{})})),backpack:[{slot:19,allowed:false}]}};window.sendHero=()=>dispatchEvent(new CustomEvent('goonk-state',{detail:structuredClone(heroTest)}));dispatchEvent(new CustomEvent('goonk-state',{detail:{mode:'map',turn:true,heroName:'Assis',heroId:1}}));});

await p.evaluate(()=>{const ctx=document.querySelector('#canvas').getContext('2d');ctx.fillStyle='rgb(0,200,0)';ctx.fillRect(0,0,800,600);});await p.waitForTimeout(100);
const frames=await p.evaluate(async()=>{const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve)),native=document.querySelector('#canvas'),ctx=native.getContext('2d');sendHero();const before=goonkMobileState.mode;await frame();const first=goonkMobileState.mode;ctx.fillStyle='rgb(0,0,200)';ctx.fillRect(0,0,800,600);await frame();const final=goonkMobileState.mode,face=document.querySelector('.hero-face'),pixel=[...face.getContext('2d').getImageData(29,32,1,1).data];return{before,first,final,pixel};});
assert.equal(frames.before,'map');assert.equal(frames.first,'map','Keep the existing view until the native canvas has been presented');assert.equal(frames.final,'hero');assert.deepEqual(frames.pixel,[0,0,200,255],'The first equipment frame already has the hero canvas, never the previous map');assert(await p.locator('#mobile-scene').isHidden());console.log('PASS',kind,'frame-by-frame equipment entry preserves the map then shows the fresh portrait',frames);

for(const viewport of[{width:390,height:844},{width:844,height:390}]){
 await p.setViewportSize(viewport);await p.waitForTimeout(100);
 await p.locator('[data-hero-slot="17"]').tap();
 // Deliberately render a desktop window before its snapshot, as the real engine does.
 const frozen=await p.evaluate(async()=>{const native=document.querySelector('#canvas');native.getContext('2d').fillStyle='rgb(200,0,0)';native.getContext('2d').fillRect(0,0,800,600);const values=[];for(let i=0;i<6;i++){await new Promise(r=>requestAnimationFrame(r));const face=document.querySelector('.hero-face');values.push({mode:goonkMobileState.mode,pixel:[...face.getContext('2d').getImageData(29,32,1,1).data],scene:getComputedStyle(document.querySelector('#mobile-scene')).display});}return values;});
 assert(frozen.every(f=>f.mode==='hero'&&f.pixel.join(',')==='0,0,200,255'&&f.scene==='none'),'Keep the previous mobile equipment; never copy the desktop book');
 const bookOpened={mode:'spellbook',heroId:1,turn:true,spellbook:{readOnly:false,scrollable:false,manaLimit:10,mana:5,page:0,pages:1,school:-1,inCombat:false,combatSpells:false,spells:[]}};
 await bridge.emit('goonk-state',bookOpened);
 await p.waitForSelector('.mobile-spellbook:not([hidden])');assert(await p.locator('#mobile-scene').isHidden());
 await p.locator('[data-close-book]').tap();
 await p.evaluate(()=>{const ctx=document.querySelector('#canvas').getContext('2d');ctx.fillStyle='rgb(0,0,200)';ctx.fillRect(0,0,800,600);sendHero();});
 await p.waitForSelector('.hero-equipment-page:not([hidden])');assert(await p.locator('#mobile-scene').isHidden());
}
assert.deepEqual(errors,[]);console.log('PASS',kind,'no desktop frame on book opening or equipment return in portrait and landscape');
});
