import {createPanelMount,useScreenComponents,renderMarkup,creatureStatsMarkup,buttonMarkup} from './ui/material-components.mjs';
import {paintCreaturePortraits} from './creature-portraits.mjs';
import {getLanguage} from './locale-state.mjs';
import {createTroopEquipment} from './troop-equipment.mjs';
import {createTroopDeployment} from './troop-deployment.mjs';
import {renderHenchmanSheet} from './henchman-sheet.mjs';
import {createArtifactSwapReturn} from './artifact-swap-return.mjs';
import {warMachinesMarkup} from './war-machine-stats.mjs';
import {artifactSetsMarkup} from './advanced-classes-details.mjs';

// Decode the paper-doll silhouette while the game initializes, before opening equipment.
if(typeof Image!=='undefined'){
 const silhouette=new Image();
 silhouette.src=new URL('./h3-theme/hero-silhouette.svg',import.meta.url).href;
 silhouette.decode?.().catch(()=>{});
}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const heroIcon=index=>Number.isInteger(index)?`<canvas class="hero-icon" width="48" height="48" data-hero-icon="${index}" aria-hidden="true"></canvas>`:'';
export const equipmentSlotNames=['Head','Shoulders','Neck','Right hand','Left hand','Torso','Right ring','Left ring','Feet','Accessory 1','Accessory 2','Accessory 3','Accessory 4','Ballista','Ammo cart','First aid tent','Catapult','Spellbook','Accessory 5'];
const equipmentSlotNamesFr=['Tête','Épaules','Cou','Main droite','Main gauche','Torse','Anneau droit','Anneau gauche','Pieds','Accessoire 1','Accessoire 2','Accessoire 3','Accessoire 4','Baliste','Munitions','Tente de soins','Catapulte','Grimoire','Accessoire 5'];
let artifactVersion=0;
if(typeof window!=='undefined')window.addEventListener('goonk-artifacts',()=>artifactVersion++);
export function paintArtifactIcons(panel){
 const atlas=window.goonkArtifactAtlas,ids=window.goonkArtifactIds;
 if(!atlas||!ids)return;
 for(const canvas of panel.querySelectorAll('[data-artifact-icon]')){
  const id=Number(canvas.dataset.artifactIcon),index=ids.get(id),key=id+':'+artifactVersion;
  if(index===undefined||canvas._artifactKey===key)continue;
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,64,64);
  ctx.drawImage(atlas,index%8*96,Math.floor(index/8)*96,96,96,0,0,64,64);
  canvas._artifactKey=key;
 }
}
export function armySlotMarkup(slot,unit,{selected=false,target=false,disabled=false,extraClass='',attrs='',ariaLabel='',portrait=()=>'',fr=true}={}){
 const label=ariaLabel||(unit?esc(`${unit.name} × ${unit.count}`):(fr?`Emplacement libre #${slot+1}`:`Empty slot #${slot+1}`));
 if(!unit){
  return `<button type="button" class="hero-army-slot hero-army-empty${target?' can-target':''}${extraClass?' '+extraClass:''}" ${attrs} aria-pressed="false" aria-label="${label}"${disabled?' disabled':''}>
   <span class="hero-army-slot-num">#${slot+1}</span>
   <div class="hero-army-empty-content">
    <span class="hero-empty" aria-hidden="true">＋</span>
    <span class="hero-army-empty-label">${fr?'Libre':'Empty'}</span>
   </div>
  </button>`;
 }
 return `<button type="button" class="hero-army-slot${selected?' selected':''}${target?' can-target':''}${extraClass?' '+extraClass:''}" ${attrs} aria-pressed="${selected}" aria-label="${label}"${disabled?' disabled':''}>
  <span class="hero-army-slot-num">#${slot+1}</span>
  <div class="hero-army-slot-content">
   <div class="hero-army-slot-art">
    ${portrait(unit)}
    <strong class="hero-army-slot-count">× ${unit.count}</strong>
   </div>
   <div class="hero-army-slot-info">
    <div class="hero-army-slot-title">
     <span class="hero-army-slot-name">${esc(unit.name)}</span>
     ${unit.shooter?'<span class="hero-army-shooter-badge" title="Ranged">🏹</span>':''}
    </div>
    ${creatureStatsMarkup(unit,{compact:true})}
   </div>
  </div>
 </button>`;
}
export function createHeroEquipment({root,command,onViewChange=()=>{},portrait=()=>'',notify=()=>{},onManage=()=>{},onUpgradeAll=()=>{}}){
 let henchmanPending=null;
 let splitEditor;
 let artifactDestination=null;
 let confirmingArtifact=false;
 let pickedSource=null;
 const swapReturn=createArtifactSwapReturn(command);
 let navScrollLeft=0;
 const troopEquipment=createTroopEquipment({root,command});
 const troopDeployment=createTroopDeployment({root,command});
 const panel=document.createElement('section');panel.className='hero-equipment-page';useScreenComponents(panel);panel.setAttribute('aria-label','Hero equipment');const mount=createPanelMount(panel,root.querySelector('.mobile-play'));panel.addEventListener('dragstart',e=>e.preventDefault());let requestedDeployment=null;let state={},tab='worn',selected=null,signature='',classic=false,selectedArmySlot=null,splitActive=false,splitAmount=1;const scrollPositions={worn:0,backpack:0,skills:0,army:0,'war-machines':0,sets:0};
 const switchView=value=>{if(value)artifactDestination=null;classic=value;root.dataset.heroView=value?'classic':'mobile';mount.toggle(!classic&&state.mode==='hero');if(tab==='army')updateSplitEditor(findHeroArmy()?.slots?.[selectedArmySlot]);onViewChange();};
 const slots=()=>tab==='worn'?state.heroWindow?.slots||[]:tab==='backpack'?state.heroWindow?.backpack||[]:[];
 const canPlaceArtifact=()=>state.turn&&state.heroWindow?.owned!==false&&state.heroWindow?.picked;
 const destination=()=>canPlaceArtifact()?slots().find(artifact=>artifact.slot===artifactDestination&&artifact.allowed):undefined;
 function renderArtifactMove(picked,fr){
  const target=destination();
  const slotName=target&&(tab==='backpack'
   ?(fr?'Sac à dos ':'Backpack ')+(target.slot-18)
   :(fr?equipmentSlotNamesFr:equipmentSlotNames)[target.slot]);
  const details=confirmingArtifact
   ?(fr?'Déplacement en cours…':'Moving artefact…')
   :slotName
   ?(fr?'Destination : ':'Destination: ')+slotName+(target.name?' · '+target.name:'')
   :fr?'Choisis un emplacement en surbrillance, puis valide le déplacement.':'Choose a highlighted slot, then confirm the move.';
  return `<section class="hero-artifact-detail" aria-live="polite">
   <h3>${esc((fr?'Déplacement : ':'Moving: ')+picked.name)}</h3>
   <p class="hero-artifact-description">${esc(details)}</p>
   ${confirmingArtifact?'':`<div class="hero-artifact-actions">
    <button type="button" class="primary" data-hero-confirm-move ${target?'':'disabled'}>${fr?'Valider':'Confirm'}</button>
    ${buttonMarkup({label:fr?'Annuler':'Cancel',attributes:'data-hero-cancel'})}
   </div>`}
  </section>`;
 }

 function findHeroArmy(hero=state.heroWindow||{}){
  const armies=state.armies||[];
  if(Number.isInteger(hero.id))return armies.find(army=>army.id===hero.id);
  return armies.find(army=>army.name===hero.name)||armies[0];
 }
 const selectedTroop=army=>selectedArmySlot===null?null:army?.slots?.[selectedArmySlot]??null;
 const openCreatureDetails=(armyId,slot)=>command?.(41,armyId,slot);
 function slotMarkup(a){const picked=state.heroWindow?.picked;const label=tab==='worn'?equipmentSlotNames[a.slot]:'Backpack '+(a.slot-18),caption=tab==='worn'&&a.slot===14&&getLanguage()==='fr'?'Munitions':label;return `<button class="hero-artifact-slot${picked&&a.allowed?' can-receive':''}" data-hero-slot="${a.slot}" aria-pressed="${picked?a.slot===artifactDestination&&a.allowed&&Boolean(canPlaceArtifact()):a.slot===selected}" ${picked&&(!a.allowed||!canPlaceArtifact())?'disabled':''} aria-label="${esc(label+': '+(a.name||'Empty'))}" title="${esc(label+': '+(a.name||'Empty'))}"><small>${caption}${a.locked?' · Locked':''}</small>${a.name?`<canvas width="64" height="64" data-artifact-icon="${a.icon}" aria-hidden="true"></canvas><strong>${esc(a.name)}</strong>`:'<span class="hero-empty" aria-hidden="true">＋</span><strong>Empty</strong>'}</button>`;}
 function renderSkills(hero){
  const description=text=>esc(text?.replace(/[{}]/g,''));
  const specialty=hero.specialty?.name?`<section class="hero-specialty">
   ${heroIcon(hero.specialty.icon)}<div><h3>Specialty</h3><strong>${esc(hero.specialty.name)}</strong><p>${description(hero.specialty.description)}</p>${hero.specialty.sourceProgression?`<p class="hero-source-specialty">${getLanguage()==='fr'?'Bonus TUM en combat uniquement':'TUM bonus during combat only'} · ${hero.specialty.sourceProgression.warMachines?(getLanguage()==='fr'?'Baliste, tente et chariot':"Ballista, tent and cart"):esc(hero.specialty.sourceProgression.family)} : +${hero.specialty.sourceProgression.attackDefense} ${hero.specialty.sourceProgression.warMachines?(getLanguage()==='fr'?'DEF (ATK pour la baliste)':'DEF (ATK for ballista)'):'ATK/DEF'} · +${hero.specialty.sourceProgression.damage} ${hero.specialty.sourceProgression.warMachines?(getLanguage()==='fr'?'dégâts de baliste':'ballista damage'):(getLanguage()==='fr'?'dégâts':'damage')} · +${hero.specialty.sourceProgression.healthPercent}% ${getLanguage()==='fr'?'PV':'HP'}</p>`:''}</div>
  </section>`:'';
  const fr=getLanguage()==='fr';
  const effects=Array.isArray(hero.campaignEffects)?hero.campaignEffects.filter(e=>[4,65].includes(e.kind)&&Number.isInteger(e.delta)&&Number.isInteger(e.remainingDays)):[];
  const campaign=effects.length?`<section class="hero-specialty"><div><h3>${fr?'Effets de campagne':'Campaign effects'}</h3><ul class="hero-campaign-effects">${effects.map(e=>{
   const amount=`${e.delta>0?'+':e.delta<0?'−':''}${Math.abs(e.delta)}`,label=e.kind===4?(fr?'Or':'Gold'):(fr?'Déplacement':'Movement');
   const duration=e.permanent?'Permanent':e.remainingDays===0?(fr?'Dernier jour':'Last day'):`${e.remainingDays} ${fr?(e.remainingDays===1?'jour restant':'jours restants'):(e.remainingDays===1?'day remaining':'days remaining')}`;
   return `<li>${label} : ${amount} ${fr?'par jour':'per day'} · ${duration}</li>`;
  }).join('')}</ul></div></section>`:'';
  const combatStats=[['Morale',hero.morale],['Luck',hero.luck]].filter(([,stat])=>stat);
  const combat=combatStats.length?`<dl class="hero-combat-stats">${combatStats.map(([name,stat])=>`<div>
   <dt>${name}</dt><dd>${heroIcon(stat.icon)}${stat.value}</dd>
  </div>`).join('')}</dl>`:'';
  return `${specialty}${campaign}${hero.caveEffects?`<section class="hero-specialty"><div><h3>Grotte mystérieuse</h3><p>${description(hero.caveEffects)}</p></div></section>`:''}${combat}<section class="hero-secondary">
   <h3>Secondary skills</h3>${hero.skills?.length?`<ul>${hero.skills.map(skill=>`<li>
    ${heroIcon(skill.icon)}<div><h4>${esc(skill.name)} <span>${esc(skill.mastery)}</span></h4><p>${description(skill.description)}</p>${skill.espionage?buttonMarkup({label:fr?'Donner des ordres à l’espion':'Give spy orders',attributes:'data-hero-espionage'+(state.turn?'':' disabled')}):''}</div>
   </li>`).join('')}</ul>`:'<p>No secondary skills learned.</p>'}
  </section>`;
 }
 function renderArmy(hero,heroArmy){
  const fr=getLanguage()==='fr';
  const slots=heroArmy?.slots||[];
  const items=Array.from({length:7},(_,i)=>slots[i]||null);
  return `<div class="hero-army-panel">
   <div class="hero-army-head">
    <p class="hero-army-help">${hero.owned===false?(fr?'Armée du héros à recruter : touche une troupe pour consulter sa fiche.':'Hero for hire: tap a unit to inspect its details.'):(fr?'Armée du héros (7 emplacements) : touche une troupe pour la scinder ou voir sa fiche animée.':'Hero army (7 slots): tap a unit to split or view animated details.')}</p>
   </div>
   <div class="hero-army-slots">
    ${items.map((unit,slot)=>{
     const isSelected=selectedArmySlot===slot;
     const isTarget=hero.owned!==false&&state.turn&&selectedArmySlot!==null&&selectedArmySlot!==slot;
     return armySlotMarkup(slot,unit,{selected:isSelected,target:isTarget,attrs:`data-army-slot="${slot}"`,portrait,fr});
    }).join('')}
   </div>
   <button class="army-upgrade-all" data-hero-upgrade-all ${!state.turn||hero.owned===false||!items.some(Boolean)?'disabled':''}><img src="./web/h3-theme/troops.svg" alt="" aria-hidden="true"><span>${fr?'Tout améliorer':'Upgrade all'}</span></button>
  </div>`;
 }
 function removeSplitEditor(){splitEditor?.remove();splitEditor=undefined;}
 function updateSplitEditor(selectedUnit){
  if(!splitActive||!mount.mounted){removeSplitEditor();return;}
  if(!splitEditor){
   splitEditor=document.createElement('div');splitEditor.className='hero-army-split-amount';
   panel.querySelector('.hero-army-split-toggle').after(splitEditor);
   renderMarkup(splitEditor,`<button type="button" data-hero-split-delta="-1">−</button>
    <input type="number" id="hero-army-split-num" min="1" value="${splitAmount}">
    <button type="button" data-hero-split-delta="1">+</button>`);
  }
  const quantity=splitEditor.querySelector('input');
  quantity.max=String(selectedUnit.count-1);quantity.value=String(splitAmount);
 }
 function saveScroll(){
  const grid=panel.querySelector('.hero-equipment-grid');
  if(grid)scrollPositions[panel.dataset.inventory]=grid.scrollTop;
  const tabs=panel.querySelector('.hero-bag-tabs');
  if(tabs)navScrollLeft=tabs.scrollLeft;
 }
 function releasePanel(){
  artifactDestination=null;
  removeSplitEditor();
  if(panel.firstChild){saveScroll();renderMarkup(panel,'');}
  mount.hide();signature='';classic=false;delete root.dataset.heroView;
 }
 function showCommanderArt(){
  const art=panel.querySelector('.hero-commander-art');
  if(!art)return;
  const painted=Boolean(window.goonkHeroIconAtlas);
  if(art.querySelector(painted?'canvas':'img'))return;
  renderMarkup(art,painted?heroIcon(state.heroWindow.commanderIcon):'<img src="./web/h3-theme/commander/defense.svg" alt="" width="24" height="24">');
 }
 function render(){
  const prevInventory=panel.dataset.inventory;
  saveScroll();
  const rebalanceFocused=panel.querySelector('[data-hero-source-rebalance]')===document.activeElement;
  const focusedMachine=document.activeElement?.dataset.warMachine;
  const focusedMachineDiscard=document.activeElement?.dataset.warMachineActive==='2';
  let focusedArmySlot=document.activeElement?.closest?.('[data-army-slot]')?.dataset.armySlot;
  const hero=state.heroWindow||{};
  if(tab==='war-machines'&&!hero.warMachines)tab='army';
  if(tab==='sets'&&!hero.artifactSets?.length)tab='worn';
  panel.dataset.inventory=tab;
  const picked=hero.picked,items=slots(),item=items.find(a=>a.slot===selected);
  panel.dataset.artifactSelected=String(!!item?.name||!!picked);
  const fr=getLanguage()==='fr',owned=hero.owned!==false;
  const backpack=tab==='backpack',skills=tab==='skills',isArmy=tab==='army',isHenchman=tab==='henchman';
  const isMachines=tab==='war-machines';
  const isSets=tab==='sets',setsLabel=fr?'Ensembles d’artefacts':'Artifact sets';
  const bagCount=hero.backpack?.filter(a=>a.name).length||0;
  const heroArmy=findHeroArmy(hero);
  const armySlots=heroArmy?.slots||[];
  const armyCount=armySlots.filter(s=>s&&s.count>0).length;
  const armyHeroKey=hero.id??hero.name;
  if(isArmy&&prevInventory==='army'&&panel._armyHeroKey!==armyHeroKey){
   selectedArmySlot=null;splitActive=false;
  }
  const selectedUnit=selectedTroop(heroArmy);panel.dataset.armySelected=String(!!selectedUnit);
  if(splitActive&&(!selectedUnit||selectedUnit.count<2||!state.turn||hero.owned===false)){
   if(splitEditor?.contains(document.activeElement))focusedArmySlot=String(selectedArmySlot);
   splitActive=false;
  }
  if(!selectedUnit)selectedArmySlot=null;
  if(selectedUnit&&selectedUnit.count>1){
   splitAmount=Math.max(1,Math.min(selectedUnit.count-1,splitAmount));
  }
  const slotsContainer=isArmy&&prevInventory==='army'?panel.querySelector('.hero-army-slots'):null;
  const nextSlots=isArmy?Array.from({length:7},(_,i)=>armySlots[i]||null):null;
  if(slotsContainer&&panel._armyHeroKey===armyHeroKey&&panel._armyLang===fr&&panel._armyOwned===owned){
   const prevSlots=panel._armyPrevSlots;
   let needsPaint=false;
   for(const existing of slotsContainer.querySelectorAll('[data-army-slot]')){
    const slot=Number(existing.dataset.armySlot);
    const unit=nextSlots[slot],prev=prevSlots[slot]||null;
    const isSelected=selectedArmySlot===slot;
    const isTarget=hero.owned!==false&&state.turn&&selectedArmySlot!==null&&selectedArmySlot!==slot;
    existing.classList.toggle('hero-army-empty',!unit);
    existing.classList.toggle('selected',isSelected);
    existing.classList.toggle('can-target',isTarget);
    existing.setAttribute('aria-pressed',String(isSelected));
    if(JSON.stringify(unit)!==JSON.stringify(prev)){
     const label=unit?`${unit.name} × ${unit.count}`:(fr?`Emplacement libre #${slot+1}`:`Empty slot #${slot+1}`);
     existing.setAttribute('aria-label',label);
     const tpl=document.createElement('template');
     tpl.innerHTML=armySlotMarkup(slot,unit,{selected:isSelected,target:isTarget,attrs:`data-army-slot="${slot}"`,portrait,fr});
     const contentSelector='.hero-army-slot-content,.hero-army-empty-content';
     existing.querySelector(contentSelector).replaceWith(tpl.content.firstElementChild.querySelector(contentSelector));
     needsPaint=true;
    }
   }
   panel._armyPrevSlots=nextSlots.map(u=>u?{...u}:null);
   if(needsPaint)paintCreaturePortraits(slotsContainer);
   panel.querySelector('[data-hero-upgrade-all]').disabled=!state.turn||hero.owned===false||!nextSlots.some(Boolean);
   const manageBtn=panel.querySelector('[data-hero-manage-troops]');
   if(manageBtn)manageBtn.disabled=!selectedUnit||!state.turn;
   const splitChk=panel.querySelector('#hero-army-split');
   splitChk.checked=splitActive;splitChk.disabled=hero.owned===false||!selectedUnit||selectedUnit.count<2||!state.turn;
   updateSplitEditor(selectedUnit);
   panel.querySelector('[data-hero-army-details]').disabled=!selectedUnit;
   if(focusedArmySlot!==undefined)panel.querySelector(`[data-army-slot="${focusedArmySlot}"]`)?.focus({preventScroll:true});
   return;
  }
  const extraSlots=[9,10,11,12,18,13,14,15,16,17];
  const extra=extraSlots.flatMap(slot=>items.filter(a=>a.slot===slot)).map(slotMarkup).join('');
  if(henchmanPending&&(henchmanPending.hero!==hero.id||henchmanPending.revision!==hero.henchman?.revision))henchmanPending=null;
  const contents=isSets?artifactSetsMarkup(hero.artifactSets,fr):isMachines?warMachinesMarkup(hero.warMachines,{canChange:state.turn&&owned&&!picked,equipped:hero.slots}):isHenchman?renderHenchmanSheet(hero,{portrait,canAct:state.turn&&hero.owned!==false,pending:!!henchmanPending}):isArmy?renderArmy(hero,heroArmy):skills?renderSkills(hero):backpack?`<p class="hero-bag-help">The backpack stores artefacts you are carrying but have not equipped. To equip one, move it from the backpack to a compatible slot.</p>${items.map(slotMarkup).join('')}`:
   `<div class="hero-body-layout">
    <div class="hero-body-stage" aria-label="Equipment on the hero’s body">
     <img class="hero-body-figure" src="./web/h3-theme/hero-silhouette.svg" alt="">${items.filter(artefact=>Number.isInteger(artefact.slot)&&artefact.slot>=0&&artefact.slot<=8).map(slotMarkup).join('')}
    </div>
    <section class="hero-extra-equipment"><h3>Accessories &amp; war machines</h3><div>${extra}</div></section>
   </div>`;
  const hint=!item?.name&&!picked?(fr?'Choisis un objet pour lire ses effets.':'Choose an item to read its effects.'):hero.owned===false?'Select an item to read its effects.':backpack?'Select an item to read its effects or move it.':
   'Five slots hold accessories. Ballista, ammo cart, first aid tent and catapult have one slot each. The spellbook has its own slot.';
  removeSplitEditor();
  renderMarkup(panel,`<header class="hero-card-head">
   <canvas class="hero-face" width="58" height="64" aria-hidden="true"></canvas>
   <div><h2>${esc(hero.name)}</h2><p>${fr?'Niveau':'Level'} ${hero.level??1} ${esc(hero.className)}</p>
    <div class="hero-vitals"><span>${heroIcon(hero.manaIcon)}${hero.mana??0} / ${hero.manaLimit??0} mana</span>
     ${hero.experience===undefined?'':`<span>${heroIcon(hero.experienceIcon)}${hero.experience.toLocaleString()} XP</span>`}</div></div>
   <button data-hero-close aria-label="${hero.owned===false?'Back':'Back to map'}">✕</button>
  </header>
  <dl class="hero-primary" translate="no" aria-label="${fr?'Statistiques principales':'Primary stats'}">${(getLanguage()==='fr'?['Attaque','Défense','Puissance','Connaissance']:['Attack','Defense','Power','Knowledge']).map((name,i)=>`<div><dt><span class="hero-stat-label-full">${name}</span><abbr class="hero-stat-label-short" title="${name}">${(getLanguage()==='fr'?['ATQ','DÉF','PUI','CON']:['ATK','DEF','PWR','KNW'])[i]}</abbr></dt><dd>${heroIcon(hero.primaryIcons?.[i])}${hero.primarySkills?.[i]??0}</dd></div>`).join('')}</dl>
  <nav class="hero-bag-tabs" aria-label="Hero sheet">
   <button data-hero-tab="army" aria-pressed="${isArmy}" ${picked?'disabled':''}>${fr?'Armée':'Army'} · ${armyCount}</button>
   <button data-hero-tab="worn" aria-pressed="${tab==='worn'}">${fr?'Équipement':'Equipment'}</button>
   ${hero.artifactSets?.length?buttonMarkup({label:setsLabel,attributes:`data-hero-tab="sets" aria-pressed="${isSets}"`,disabled:!!picked}):''}
   ${hero.canRebalanceSourceArtifacts?`<button type="button" data-hero-source-rebalance ${picked||!state.turn||hero.owned===false?'disabled':''} title="${fr?'Actualiser les bonus des objets qui équilibrent les caractéristiques':'Refresh equipped artifacts that balance primary stats'}">${fr?'Rééquilibrer':'Rebalance'}</button>`:''}
   <button data-hero-tab="backpack" aria-pressed="${backpack}">${fr?'Sac':'Backpack'} · ${bagCount}</button>
   <button data-hero-tab="skills" aria-pressed="${skills}" ${picked?'disabled':''}>${fr?'Compétences':'Skills'}</button>
   ${hero.warMachines?`<button data-hero-tab="war-machines" aria-pressed="${isMachines}" ${picked?'disabled':''}>${fr?'Machines de guerre':'War machines'}</button>`:''}
   ${hero.henchman?`<button data-hero-tab="henchman" aria-pressed="${isHenchman}" ${picked&&!hero.henchman.canEquipHeldBanner?'disabled':''}>${fr?'Compagnon':'Henchman'}</button>`:''}
   ${hero.owned===false?'':'<button data-hero-classic>Classic</button>'}
   ${Number.isInteger(hero.commanderIcon)?`<button data-hero-commander aria-label="${fr?'Ouvrir le commandant':'Open commander'}" ${picked?'disabled':''}><span class="hero-commander-art" aria-hidden="true"></span><span>${fr?'Commandant':'Commander'}</span></button>`:''}
  </nav>
  <section class="hero-equipment-grid" aria-label="${isSets?setsLabel:isMachines?(fr?'Machines de guerre':'War machines'):isArmy?'Army':skills?'Skills':backpack?'Backpack artefacts':'Worn artefacts'}">${contents}</section>
  ${skills||isHenchman||isMachines||isSets?'':isArmy?`
    <div class="hero-army-dock-tools">
     <button type="button" class="hero-army-details-btn" data-hero-army-details ${!selectedUnit?'disabled':''} title="${fr?'Voir la fiche détaillée de la créature':'View creature details'}">${fr?'🔍 Fiche':'🔍 Details'}</button>
     ${state.troopEquipment?`<button type="button" data-hero-troop-equipment title="${fr?'Équiper une troupe avec un objet du sac':'Equip a troop with an item from your backpack'}">${fr?'Objets de troupe':'Troop items'}</button>`:''}
     ${hero.owned===false?'':`<button type="button" data-hero-manage-troops ${!selectedUnit||!state.turn?'disabled':''}>${fr?'Gérer la troupe':'Manage troop'}</button>`}
     <label class="hero-army-split-toggle">
      <input type="checkbox" id="hero-army-split" ${splitActive?'checked':''} ${hero.owned===false||!selectedUnit||selectedUnit.count<2||!state.turn?'disabled':''}>
      <span>${fr?'Scinder':'Split'}</span>
     </label>
     <button type="button" class="back-button" data-hero-army-back>${fr?'Retour':'Back'}</button>
    </div>
   `:picked&&owned?renderArtifactMove(picked,fr):`<section class="hero-artifact-detail" aria-live="polite">
    <h3>${esc(item?.name||'Choose an artefact')}</h3>
    <p class="hero-artifact-description">${esc(item?.description?.replace(/[{}]/g,'')||hint)}</p>
    ${!owned||!item?.name?'':`<div class="hero-artifact-actions">
     <button class="primary" data-hero-move ${item.locked||item.movable===false||!state.turn?'disabled':''}>Move item</button>
     ${item?.canDisassemble?`<button data-hero-combine="1" ${!state.turn?'disabled':''}>${fr?'Démonter':'Disassemble'}</button>`:item?.canAssemble?`<button data-hero-combine="0" ${!state.turn?'disabled':''}>${fr?'Assembler':'Assemble'}</button>`:''}
    </div>`}
   </section>`}`);
  showCommanderArt();
  if(isArmy){
   updateSplitEditor(selectedUnit);
   panel._armyHeroKey=armyHeroKey;panel._armyLang=fr;panel._armyOwned=owned;
   panel._armyPrevSlots=Array.from({length:7},(_,i)=>armySlots[i]?{...armySlots[i]}:null);
   paintCreaturePortraits(panel);
  }
  panel.querySelector('.hero-equipment-grid').scrollTop=scrollPositions[tab]||0;
  panel.querySelector('.hero-bag-tabs').scrollLeft=navScrollLeft;
  if(rebalanceFocused)panel.querySelector('[data-hero-source-rebalance]')?.focus({preventScroll:true});
  if(focusedMachine!==undefined){
   const actionKind=focusedMachineDiscard?'[data-war-machine-active="2"]':':not([data-war-machine-active="2"])';
   panel.querySelector(`[data-war-machine="${focusedMachine}"]${actionKind}`)?.focus({preventScroll:true});
  }
  if(focusedArmySlot!==undefined)panel.querySelector(`[data-army-slot="${focusedArmySlot}"]`)?.focus({preventScroll:true});
 }
 panel.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button||button.disabled)return;
  if(button.hasAttribute('data-hero-espionage')){command(124,state.heroWindow.id);return;}
  if(button.hasAttribute('data-war-machine')){
   command(117,state.heroWindow.id,Number(button.dataset.warMachine),Number(button.dataset.warMachineActive));
   return;
  }
  if(button.hasAttribute('data-henchman-action')){
   const hero=state.heroWindow;if(!hero?.henchman||henchmanPending||!state.turn||hero.owned===false)return;
   henchmanPending={hero:hero.id,revision:hero.henchman.revision};
   command(112,hero.id,Number(button.dataset.henchmanAction),Number(button.dataset.henchmanSlot??-1),Number(button.dataset.henchmanCreature??-1),hero.henchman.revision);render();return;
  }
  if(button.hasAttribute('data-hero-combine')){if(Number.isInteger(selected)&&!state.heroWindow?.picked){button.disabled=true;command(111,state.heroWindow.id,selected,Number(button.dataset.heroCombine));}return;}
  if(button.hasAttribute('data-hero-source-rebalance')){command(102,state.heroWindow.id);notify(getLanguage()==='fr'?'Actualisation des bonus demandée.':'Artifact refresh requested.');return;}
  if(button.hasAttribute('data-hero-upgrade-all')){const army=findHeroArmy();if(army)onUpgradeAll(army.id);return;}
  if(button.hasAttribute('data-hero-manage-troops')){const army=findHeroArmy();if(army&&selectedArmySlot!==null)onManage(army.id,selectedArmySlot);return;}
  if(button.hasAttribute('data-hero-troop-equipment')){troopEquipment.show(selectedArmySlot,button);return;}
  if(button.hasAttribute('data-hero-commander')){command(85);return;}
  if(button.hasAttribute('data-hero-classic')){switchView(true);return;}
  if(button.hasAttribute('data-hero-close')||button.hasAttribute('data-hero-army-back')){command(63);return;}
  if(button.dataset.heroTab){artifactDestination=null;tab=button.dataset.heroTab;selected=null;selectedArmySlot=null;splitActive=false;render();return;}
  if(button.dataset.heroSplitDelta!==undefined){
   const delta=Number(button.dataset.heroSplitDelta);
   const heroArmy=findHeroArmy();
   const selUnit=selectedTroop(heroArmy);
   if(selUnit&&selUnit.count>1){
    splitAmount=Math.max(1,Math.min(selUnit.count-1,splitAmount+delta));
    render();
   }
   return;
  }
  if(button.hasAttribute('data-hero-army-details')){
   const army=findHeroArmy();
   if(selectedTroop(army))openCreatureDetails(army.id,selectedArmySlot);
   return;
  }
  if(button.dataset.armySlot!==undefined){
   const slot=Number(button.dataset.armySlot);
   const hero=state.heroWindow||{};
   const heroArmy=findHeroArmy(hero);
   if(!heroArmy)return;
   const unit=heroArmy.slots?.[slot]||null;
   if(hero.owned===false&&unit&&event.target.closest('.hero-army-slot-art')){selectedArmySlot=slot;openCreatureDetails(heroArmy.id,slot);return;}
   if(selectedArmySlot===null){
    if(unit){
     selectedArmySlot=slot;
     splitActive=false;
     splitAmount=Math.max(1,Math.floor(unit.count/2));
     render();
    }
    return;
   }
   if(selectedArmySlot===slot){
    if(hero.owned===false)openCreatureDetails(heroArmy.id,slot);
    else{selectedArmySlot=null;splitActive=false;render();}
    return;
   }
   if(hero.owned!==false&&state.turn){
    const fromSlot=selectedArmySlot;
    if(splitActive&&splitAmount>0){
     const selUnit=selectedTroop(heroArmy);
     if(unit&&selUnit&&unit.id!==selUnit.id){
      notify(getLanguage()==='fr'?'Choisis un emplacement libre pour scinder.':'Choose an empty slot to split.');
      return;
     }
     selectedArmySlot=null;splitActive=false;
     command(11,heroArmy.id,fromSlot,heroArmy.id,slot,splitAmount);
    }else{
     const fromUnit=selectedTroop(heroArmy);
     if(fromUnit&&(!unit||fromUnit.id!==unit.id)){
      const previewSlots=heroArmy.slots.slice();
      previewSlots[slot]=fromUnit;
      previewSlots[fromSlot]=unit;
      state={...state,armies:state.armies.map(army=>army===heroArmy?{...army,slots:previewSlots}:army)};
      signature='';
     }
     selectedArmySlot=null;
     command(10,heroArmy.id,fromSlot,heroArmy.id,slot,0);
    }
    if(state.mode==='hero')render();
   }else{
    if(unit){selectedArmySlot=slot;render();}
   }
   return;
  }
  if(button.dataset.heroSlot!==undefined){
   if(confirmingArtifact)return;
   const slot=Number(button.dataset.heroSlot);
   if(state.heroWindow?.picked){
    artifactDestination=slot;
    render();
    panel.querySelector('[data-hero-confirm-move]:not([disabled])')?.focus({preventScroll:true});
   }
   else if(slot===17&&slots().find(a=>a.slot===slot)?.name&&(state.heroWindow?.owned===false||state.turn)){command(62,slot);}
   else{selected=slot;render();}
   return;
  }
  if(button.hasAttribute('data-hero-move')&&selected!==null){pickedSource=selected;command(62,selected);}
  if(button.hasAttribute('data-hero-confirm-move')){
   const target=destination();
   if(!target)return;
   swapReturn.begin(pickedSource,target,state.heroWindow.picked.name);
   artifactDestination=null;
   selected=null;
   confirmingArtifact=true;
   render();
   command(62,target.slot);
  }
  if(button.hasAttribute('data-hero-cancel')){
   artifactDestination=null;
   selected=null;
   render();
   command(64);
  }
 });
 panel.addEventListener('input',event=>{
  if(event.target.id==='hero-army-split-num'){
   const val=Number(event.target.value);
   const heroArmy=findHeroArmy();
   const selUnit=selectedTroop(heroArmy);
   if(selUnit&&Number.isInteger(val)&&val>=1&&val<selUnit.count){
    splitAmount=val;
   }
  }
 });
 panel.addEventListener('change',event=>{
  if(event.target.id==='hero-army-split'){
   splitActive=event.target.checked;
   const heroArmy=findHeroArmy();
   const selUnit=selectedTroop(heroArmy);
   if(selUnit)splitAmount=Math.max(1,Math.floor(selUnit.count/2));
   render();
  }
 });
 window.addEventListener('goonk-language',()=>{
  const spyOrders=tab==='skills'&&state.heroWindow?.skills?.some(skill=>skill.espionage);
  if((tab==='sets'||tab==='war-machines'||spyOrders)&&mount.mounted)render();
 });
 return{showDeployment(slot){if(state.mode==='hero')troopDeployment.show(slot);else if(state.mode==='map'){requestedDeployment=slot;command(55);}},showMobile(){switchView(false);},showArmy(){tab='army';selected=null;selectedArmySlot=null;splitActive=false;if(state.mode==='hero')switchView(false);},update(next){troopDeployment.update(next);troopEquipment.update(next);if(!['hero','creature'].includes(state.mode)&&next.mode==='hero'&&next.heroWindow?.owned===false){tab='skills';selected=null;selectedArmySlot=null;splitActive=false;scrollPositions.worn=0;scrollPositions.backpack=0;scrollPositions.skills=0;scrollPositions.army=0;}if(next.heroWindow?.id!==state.heroWindow?.id)artifactDestination=null;if(confirmingArtifact){confirmingArtifact=swapReturn.settle(next.heroWindow);signature='';}state=next;if(artifactDestination!==null&&!destination())artifactDestination=null;if(requestedDeployment!==null&&next.mode==='hero'){const slot=requestedDeployment;requestedDeployment=null;troopDeployment.show(slot);}if(next.mode!=='hero'){releasePanel();return;}root.dataset.heroView=classic?'classic':'mobile';mount.toggle(!classic);const key=JSON.stringify([next.heroWindow,next.turn,next.armies,next.troopDeployment]);if(key!==signature){signature=key;render();}},paint(source){if(troopDeployment.paint())return true;if(troopEquipment.paint())return true;if(!mount.mounted)return false;if(document.hidden)return true;const rect=state.heroWindow?.portrait,face=panel.querySelector('.hero-face');if(face&&rect?.w){face.getContext('2d').drawImage(source,rect.x*source.width/800,rect.y*source.height/600,rect.w*source.width/800,rect.h*source.height/600,0,0,58,64);}const heroAtlas=window.goonkHeroIconAtlas;
  if(heroAtlas){
   showCommanderArt();
   for(const canvas of panel.querySelectorAll('[data-hero-icon]')){
    if(canvas._heroIconAtlas===heroAtlas)continue;
    const index=Number(canvas.dataset.heroIcon),size=canvas.width,columns=heroAtlas.width/size,ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(heroAtlas,index%columns*size,Math.floor(index/columns)*size,size,size,0,0,size,size);
    canvas._heroIconAtlas=heroAtlas;
   }
  }
  paintArtifactIcons(panel);
  return true;
 }};
}
