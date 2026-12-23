import {disposeMaterialRoot} from './ui/mui-runtime.mjs';
import {renderMarkup} from './ui/material-components.mjs';
export function heroManaText(mana,limit,language='en'){if(!Number.isFinite(mana))return '';return `${language==='fr'?'Magie':'Mana'} ${Math.max(0,Math.floor(mana))}${Number.isFinite(limit)?'/'+Math.max(0,Math.floor(limit)):''}`;}
export function movementBand(hero){const points=Math.max(0,Number(hero.movement)||0),limit=Number(hero.movementLimit);return points===0?'empty':points>=(limit>0?limit*.5:1000)?'high':points>=(limit>0?limit*.2:400)?'medium':'low';}
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function heroMagicStatus(hero,language){
 const mana=heroManaText(hero.mana,hero.manaLimit,language);
 const noBook=hero.hasSpellbook===false;
 if(!mana&&!noBook)return '';
 const missing=language==='fr'?'Sans grimoire':'No spellbook';
 return `<span class="hero-magic-status">${mana?`<span class="hero-mana">${mana}</span>`:''}${noBook?`<span class="hero-no-spellbook">${missing}</span>`:''}</span>`;
}
// Movement points are native values, not an estimated number of terrain steps.
export function heroMovementSummary(state,language='en'){
 const heroes=state.heroes?.length?state.heroes:state.heroName?[{name:state.heroName,movement:state.movement,mana:state.heroMana,manaLimit:state.heroManaLimit,hasSpellbook:state.heroHasSpellbook}]:[];
 if(!heroes.length)return '';
 const selected=heroes.findIndex(hero=>Number.isInteger(hero.id)&&Number.isInteger(state.heroId)?hero.id===state.heroId:hero.name===state.heroName);
 const fr=language==='fr',unit=fr?'M':'MP',label=fr?'Déplacements et magie restants des héros':'Heroes’ remaining movement and mana',solo=heroes.length<=1;
 return `<section class="hero-movement-summary" data-ui="hero-movement" data-hero-solo="${solo}" aria-label="${label}"><span class="hero-movement-summary__scroll-slot" data-hero-scroll-slot="-1" data-hero-scroll-label="${fr?'Héros précédents':'Previous heroes'}"></span><ul class="hero-movement-list">${heroes.map((hero,i)=>{const points=Number.isFinite(hero.movement)?Math.max(0,Math.floor(hero.movement)):null;return `<li data-hero-row="${Number.isInteger(hero.index)?hero.index:i}" data-movement-band="${movementBand(hero)}" class="hero-movement-item${i===selected?' is-active':''}${points===0?' is-exhausted':''}"><button data-hero-index="${Number.isInteger(hero.index)?hero.index:i}" aria-pressed="${i===selected}" ${!state.turn||solo?'disabled':''}><strong translate="no">${escape(hero.name)}</strong><span>${points===null?'—':points.toLocaleString(fr?'fr-FR':'en-US')} ${unit}</span>${heroMagicStatus(hero,language)}</button></li>`;}).join('')}</ul><span class="hero-movement-summary__scroll-slot" data-hero-scroll-slot="1" data-hero-scroll-label="${fr?'Héros suivants':'More heroes'}"></span></section>`;
}

function paintRosterScroll(list, slots) {
  const max=list.scrollWidth-list.clientWidth;
  const overflow=list.scrollWidth-list.parentElement.clientWidth;
  let mounted=false;
  for (const slot of slots) {
    const current=slot.firstElementChild;
    if (overflow<2) {
      if (current) {
        const focused=slot.contains(slot.ownerDocument.activeElement);
        disposeMaterialRoot(slot, false);
        if (focused) list.querySelector('[aria-pressed=true]:not(:disabled)')?.focus({preventScroll:true});
      }
      continue;
    }
    const direction=slot.dataset.heroScrollSlot;
    const previous=direction==='-1';
    const disabled=previous?list.scrollLeft<2:list.scrollLeft>=max-2;
    if (current) current.disabled=disabled;
    else {
      const label=escape(slot.dataset.heroScrollLabel);
      const glyph=previous?'‹':'›';
      renderMarkup(slot,`<button class="hero-scroll" data-hero-scroll="${direction}" aria-label="${label}" ${disabled?'disabled':''}>${glyph}</button>`);
      mounted=true;
    }
  }
  if (mounted) paintRosterScroll(list, slots);
}

// One observer for the persistent navigation, rather than one per state update.
export function watchHeroMovement(nav){
 let scrollSlots=[];
 const paint=()=>{
 const nextSlots=[...nav.querySelectorAll('[data-hero-scroll-slot]')];
  for (const slot of scrollSlots) {
    if (!nextSlots.includes(slot)) disposeMaterialRoot(slot, false);
  }
  scrollSlots=nextSlots;
  const list=nav.querySelector('.hero-movement-list');
  if (list) paintRosterScroll(list, scrollSlots);
 };
 nav.addEventListener('scroll',paint,true);
 nav.ownerDocument.addEventListener('load',event=>{if(event.target.matches('link[rel=stylesheet]'))paint();},true);
 const observer=new ResizeObserver(paint);observer.observe(nav);
 return paint;
}
