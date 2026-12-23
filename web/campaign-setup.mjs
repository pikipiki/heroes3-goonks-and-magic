import {useScreenComponents,renderMarkup} from './ui/material-components.mjs';
import {getLanguage} from './locale-state.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const literalName=name=>`<bdi translate="no">${esc(name)}</bdi>`;
const progressWords={fr:{done:'Terminé',locked:'Verrouillé'},en:{done:'Completed',locked:'Locked'}};
function scenarioOption(scenario,selected){
 const named=scenario.name&&!scenario.name.startsWith('map.');
 const words=progressWords[named?getLanguage():'en'];
 const progress=scenario.completed?' · '+words.done:scenario.available?'':' · '+words.locked;
 return `<option value="${scenario.id}" ${named?'translate="no"':''} ${scenario.id===selected?'selected':''} ${scenario.available?'':'disabled'}>${esc(named?scenario.name:'Scenario '+(scenario.id+1))}${progress}</option>`;
}
const modes=new Set(['campaign-scenario','campaign-intro','campaign-loading']);
function paintCampaign(panel, state, source) {
 const sourceScaleX = source.width / 800;
 const sourceScaleY = source.height / 600;
 function paintRegion(canvas, region) {
  if (!canvas || !region?.w) return;
  const box = canvas.getBoundingClientRect();
  const pixelRatio = Math.min(devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(box.width * pixelRatio));
  const height = Math.max(1, Math.round(box.height * pixelRatio));
  if (canvas.width !== width || canvas.height !== height) {
   canvas.width = width;
   canvas.height = height;
  }
  const context = canvas.getContext('2d');
  const scale = Math.min(width / region.w, height / region.h);
  const drawWidth = region.w * scale;
  const drawHeight = region.h * scale;
  context.fillStyle = '#19130c';
  context.fillRect(0, 0, width, height);
  context.drawImage(
   source,
   region.x * sourceScaleX, region.y * sourceScaleY, region.w * sourceScaleX, region.h * sourceScaleY,
   (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight
  );
 }
 paintRegion(panel.querySelector('.campaign-map'), state.campaignScenario?.mapRect);
 paintRegion(panel.querySelector('.campaign-video'), state.rect || {x: 0, y: 0, w: 800, h: 600});
 for (const bonus of state.campaignScenario?.bonuses || []) {
  paintRegion(panel.querySelector(`[data-campaign-bonus-preview="${bonus.id}"]`), bonus.rect);
 }
}

export function createCampaignSetup({root,command}){
 const play = root.querySelector('.mobile-play');
 let panel, state = {}, key = '', starting = false, requested = null;
 const campaignSelects=['data-campaign-scenario-select','data-campaign-difficulty'];
 function focusedSelect(active){const select=active?.closest('.material-select-host')?.previousElementSibling;return campaignSelects.find(name=>select?.hasAttribute(name));}
 function render(chosen){const data=state.campaignScenario||{},intro=state.mode==='campaign-intro',loading=state.mode==='campaign-loading',scroll=panel.querySelector('.campaign-scroll')?.scrollTop||0,active=document.activeElement,focus=active?.dataset.campaignBonus,select=chosen||focusedSelect(active);
 renderMarkup(panel,`<header><div><small>Campaign</small><h1>${data.name?literalName(data.name):intro?'Campaign introduction':'Starting scenario…'}</h1></div>${!intro&&!loading?'<button data-campaign-back>← Back</button>':''}</header>${intro||loading?`<div class="campaign-interlude">${intro?'<canvas class="campaign-video" aria-label="Campaign introduction"></canvas><p>The introduction is playing. Continue whenever you are ready.</p>':'<h2>Starting scenario…</h2><p>The engine is preparing the adventure.</p>'}</div>`:`<div class="campaign-body"><div class="campaign-regions"><canvas class="campaign-map" aria-label="Campaign regions"></canvas></div><div class="campaign-scroll"><label>Scenario<select data-campaign-scenario-select>${(data.scenarios||[]).map(scenario=>scenarioOption(scenario,data.selected)).join('')}</select></label><h2>${data.scenarioName?literalName(data.scenarioName):''}</h2><p class="campaign-description">${esc(data.scenarioDescription).replace(/[{}]/g,'')}</p><h2>Starting bonus</h2><p class="campaign-bonus-help">${data.bonuses?.length?'Choose a bonus to enable the start button.':'No starting bonus is required for this scenario.'}</p><div class="campaign-bonuses">${(data.bonuses||[]).map(b=>`<button data-campaign-bonus="${b.id}" aria-pressed="${b.id===data.bonus}"><canvas width="58" height="64" data-campaign-bonus-preview="${b.id}" aria-hidden="true"></canvas><span>${esc(b.description||'Bonus '+(b.id+1)).replace(/[{}]/g,'')}</span></button>`).join('')}</div><label>Difficulty${data.chooseDifficulty?`<select data-campaign-difficulty>${['Easy','Normal','Hard','Expert','Impossible'].map((name,i)=>`<option value="${i}" ${i===data.difficulty?'selected':''}>${name}</option>`).join('')}</select>`:`<span>${['Easy','Normal','Hard','Expert','Impossible'][data.difficulty]||'Normal'} · Set by the campaign</span>`}</label></div></div>`}<footer>${loading?'<p role="status">Loading the adventure…</p>':intro?'<button class="primary" data-campaign-continue>Continue →</button>':`<p role="status">${starting?'Starting scenario…':requested!==null?'Updating scenario…':data.canStart?'Ready to play':'Select a starting bonus before continuing.'}</p><button class="primary" data-campaign-start ${starting||requested!==null||!data.canStart?'disabled':''} ${starting?'aria-busy="true"':''}>${starting?'Starting scenario…':'Start scenario'}</button>`}</footer>`);
 const scroller=panel.querySelector('.campaign-scroll');if(scroller)scroller.scrollTop=scroll;if(focus!==undefined)panel.querySelector(`[data-campaign-bonus="${focus}"]`)?.focus({preventScroll:true});else if(select){useScreenComponents(panel);panel.querySelector(`[${select}]+.material-select-host [role=combobox]`)?.focus({preventScroll:true});}
 }
 function handleClick(event) {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.hasAttribute('data-campaign-back')) command(0);
  if (button.hasAttribute('data-campaign-continue')) command(68);
  if (button.dataset.campaignBonus !== undefined) command(66, Number(button.dataset.campaignBonus));
  if (button.hasAttribute('data-campaign-start')) {
   starting = true;
   render();
   command(67);
  }
 }

 function handleChange(event) {
  const field = event.target;
  if (field.hasAttribute('data-campaign-scenario-select')) {
   requested = Number(field.value);
   command(65, requested);
   render('data-campaign-scenario-select');
  }
  if (field.hasAttribute('data-campaign-difficulty')) command(69, Number(field.value));
 }

 function mountPanel() {
  panel = document.createElement('section');
  panel.className = 'campaign-setup';
  panel.setAttribute('aria-label', 'Campaign setup');
  useScreenComponents(panel);
  panel.addEventListener('click', handleClick);
  panel.addEventListener('change', handleChange);
  play.append(panel);
 }

 function unmountPanel() {
  panel.removeEventListener('click', handleClick);
  panel.removeEventListener('change', handleChange);
  panel.remove();
  panel = undefined;
  key = '';
  starting = false;
  requested = null;
 }

 function clearNav() {
  const navigation = root.querySelector(':scope>.mobile-nav');
  if (panel && navigation && navigation.childElementCount) renderMarkup(navigation, '', {stable:true});
 }


 return {
  update(next) {
   state = next;
   if (!modes.has(state.mode)) {
    if (panel) unmountPanel();
    return;
   }
   if (!panel) mountPanel();
   clearNav();
   queueMicrotask(clearNav);
   if (requested === state.campaignScenario?.selected) requested = null;
   if (state.mode !== 'campaign-scenario') starting = false;
   const signature = JSON.stringify([state.mode, state.campaignScenario, starting, requested, getLanguage()]);
   if (key !== signature) {
    key = signature;
    render();
   }
  },
  paint(source) {
   if (!panel) return false;
   paintCampaign(panel, state, source);
   return true;
  },
  get active() {
   return Boolean(panel);
  },
 };
}
