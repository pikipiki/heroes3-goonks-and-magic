import {useRailChrome} from './rail-chrome.mjs';
import {usePurchaseContext} from './purchase-context.mjs';
import {useHeroSummary} from './hero-summary.mjs';
const observedRoots=new WeakSet();
export function useKingdomChrome(root){
 if(!observedRoots.has(root)){observedRoots.add(root);new ResizeObserver(()=>useKingdomChrome(root)).observe(root);}
 const header=root.querySelector('.mobile-top');
 usePurchaseContext(root);
 useRailChrome(root);
 const hero=root.querySelector('.hero-equipment-page:not([hidden])');if(hero)useHeroSummary(hero,hero.querySelector('.hero-card-head'));
 const chromeHeight=Math.ceil(header.getBoundingClientRect().height);if(chromeHeight&&root.style.getPropertyValue('--ui-kingdom-chrome-height')!==chromeHeight+'px')root.style.setProperty('--ui-kingdom-chrome-height',chromeHeight+'px');
 const mapRail=root.dataset.mode==='map'&&root.clientWidth>root.clientHeight&&root.clientHeight<600;
 root.dataset.uiMapRail=String(mapRail);
 const townRail=root.dataset.mode==='town'&&root.clientWidth>root.clientHeight&&root.clientHeight<600;root.dataset.uiTownRail=String(townRail);
 const calendar=root.querySelector('.mobile-calendar'),calendarParent=mapRail||townRail?root:header;
 calendar?.classList.toggle('ui-rail-calendar',mapRail||townRail);
 if(calendar&&calendar.parentElement!==calendarParent)calendarParent.append(calendar);
}
