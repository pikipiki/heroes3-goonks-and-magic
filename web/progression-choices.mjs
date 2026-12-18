import {useScreenComponents,screenHeaderMarkup,renderMarkup} from './ui/material-components.mjs';
import {useModalBoundary} from './ui/modal-boundary.mjs';
import {getLanguage,translate} from './i18n.mjs';
import {plainGameText} from './game-text.mjs';
import {careerEffectsMarkup} from './advanced-classes-details.mjs';
import {careerChoiceName,commanderCareerCopy} from './advanced-classes-locales.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=(a,b)=>getLanguage()==='fr'?b:a;
if(typeof document!=='undefined'){const s=document.createElement('link');s.rel='stylesheet';s.href=new URL('./progression.css',import.meta.url).href;document.head.append(s);}
export function paintProgressionArtifacts(root){
 const atlas=window.goonkArtifactAtlas,ids=window.goonkArtifactIds;if(!atlas||!ids)return;
 for(const c of root.querySelectorAll('[data-progression-icon]')){const id=Number(c.dataset.progressionIcon),i=ids.get(id);if(i===undefined||c._atlas===atlas&&c._id===id)continue;c.getContext('2d').drawImage(atlas,i%8*96,Math.floor(i/8)*96,96,96,0,0,64,64);c._atlas=atlas;c._id=id;}
}
function buildProgressionShell(panel, data) {
 const families = [...new Map(data.choices.filter(choice => Number.isInteger(choice.familyId)).map(choice => [choice.familyId,choice.familyName]))];
 const familyField = families.length ? `<label class="progression-family">${tr('Goonk family','Famille de Goonks')}<select data-progression-family>${families.map(([familyId,name])=>`<option value="${familyId}">${esc(name)}</option>`).join('')}</select></label>` : '';
 const rules = plainGameText((data.lines || []).filter(line => line !== 'or').join('\n'));
 const career = data.progression === 'commander-career';
 const copy = commanderCareerCopy(getLanguage()==='fr');
 const introduction = career ? `<p>${esc(copy.prompt)}</p>` : `<details class="progression-rules"><summary>${tr('Rules and price','Règles et coût')}</summary><p>${esc(rules)}</p></details>`;
 const confirm = career ? tr('Confirm specialization','Valider la spécialisation') : tr('Confirm purchase','Confirmer l’achat');
 const cancel = career ? '' : `<button type="button" data-progression-cancel>${tr('Leave without paying','Repartir sans payer')}</button>`;
 panel.dataset.progressionKind = data.progression;
 const title = career ? copy.title : data.visitedObject || data.title;
 renderMarkup(panel, `${screenHeaderMarkup({title,titleId:'progression-title',closeAttributes:career?'data-progression-cancel':''})}<div class="progression-scroll">${introduction}${familyField}<div class="progression-offers"></div></div><footer><p class="progression-summary" aria-live="polite"></p><button type="button" class="primary" data-progression-confirm>${confirm}</button>${cancel}</footer>`);
 if(career)panel.setAttribute('translate','no');
 else panel.removeAttribute('translate');
}

function renderFamilyOffers(panel, choices, family) {
 const offers = choices.map((choice, index) => {
  const hasFamily = Number.isInteger(choice.familyId);
  if (hasFamily && choice.familyId !== family) return '';
  const label = hasFamily ? choice.label.split('\n').slice(1).join('\n') : careerChoiceName(choice,getLanguage()==='fr');
  const icon = Number.isInteger(choice.icon) ? `<canvas width="64" height="64" data-progression-icon="${choice.icon}" aria-hidden="true"></canvas>` : '';
  return `<button type="button" data-progression-choice="${index}" class="progression-offer">${icon}<span>${esc(label)}</span>${careerEffectsMarkup(choice.career,getLanguage()==='fr')}<strong class="progression-choice-status"></strong></button>`;
 }).join('');
 renderMarkup(panel.querySelector('.progression-offers'), offers);
}

function patchProgression(panel, data, family, requested, selected) {
 const choice = data.choices[selected], field = panel.querySelector('[data-progression-family]');
 if (field && document.activeElement !== field) field.value = String(family);
 for (const button of panel.querySelectorAll('[data-progression-choice]')) {
  const option = data.choices[Number(button.dataset.progressionChoice)];
  button.disabled = !option.selectable;
  button.setAttribute('aria-pressed', String(Boolean(option.selected)));
  const label = button.querySelector('.progression-choice-status');
  const value = option.selected ? tr('✓ Selected','✓ Sélectionnée') : tr('Choose','Choisir');
  if (label.textContent !== value) label.textContent = value;
 }
 const summary = panel.querySelector('.progression-summary');
 const choiceName = choice && (data.progression==='commander-career' ? careerChoiceName(choice,getLanguage()==='fr') : translate(choice.label));
 const label = requested !== null ? tr('Selecting…','Sélection…') : choiceName || tr('Choose an improvement.','Choisis une amélioration.');
 if (summary.textContent !== label) summary.textContent = label;
 panel.querySelector('[data-progression-confirm]').disabled = requested !== null || !choice || Number.isInteger(choice.familyId) && choice.familyId !== family;
}

function mountProgressionPanel(root, handleChange, handleClick) {
  const panel = document.createElement('section');
  panel.className = 'progression-page progression-choices';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-labelledby','progression-title');
  panel.addEventListener('change', handleChange);
  panel.addEventListener('click', handleClick);
  root.append(panel);
  useScreenComponents(panel);
  return panel;
}

export function createProgressionChoices({root, command}) {
 let panel, data, identity = '', family = null, requested = null, signature = '';
 const selected = () => data.choices.findIndex(choice => choice.selected);
 const patch = () => {
  if (panel) patchProgression(panel, data, family, requested, selected());
 };
 function select(index) {
  if (!data.choices[index]?.selectable) return;
  requested = selected() === index ? null : index;
  command(98, index, data.queryId);
  patch();
 }
 function handleChange(event) {
  if (!event.target.matches('[data-progression-family]')) return;
  family = Number(event.target.value);
  renderFamilyOffers(panel, data.choices, family);
  const index = data.choices.findIndex(choice => choice.familyId === family);
  if (index >= 0) select(index);
  patch();
 }
 function handleClick(event) {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.dataset.progressionChoice !== undefined) select(Number(button.dataset.progressionChoice));
  if (button.hasAttribute('data-progression-confirm') && selected() >= 0 && requested === null) {
   button.disabled = true;
   command(99, selected(), data.queryId);
  }
  if (button.hasAttribute('data-progression-cancel')) command(100, 0, data.queryId);
 }
 function unmountPanel() {
  panel.removeEventListener('change', handleChange);
  panel.removeEventListener('click', handleClick);
  useModalBoundary(panel).setOpen(false);
  renderMarkup(panel, '');
  panel.remove();
  panel = undefined;
  identity = signature = '';
  requested = null;
 }
 window.addEventListener('goonk-language',()=>{
  if(!panel?.isConnected||data.progression!=='commander-career')return;
  buildProgressionShell(panel,data);
  renderFamilyOffers(panel,data.choices,family);
  patch();
 });
 return {
  update(next) {
   data = next.mode === 'dialog' && next.dialogPresentation?.progression ? next.dialogPresentation : null;
   root.toggleAttribute('data-progression-choice', Boolean(data));
   if (!data) {
    if (panel) unmountPanel();
    return false;
   }
   if (!panel) panel = mountProgressionPanel(root, handleChange, handleClick);
   const query = next.windowToken + ':' + data.queryId;
   const structure = JSON.stringify([getLanguage(), data.progression, data.choices.map(choice => [choice.label,choice.familyId,choice.familyName,choice.icon,choice.career])]);
   if (identity !== query) {
    identity = query;
    family = data.choices.find(choice => choice.selected)?.familyId ?? data.choices[0]?.familyId ?? null;
    requested = null;
    signature = '';
   }
   if (requested !== null && selected() === requested) requested = null;
   if (signature !== structure) {
    signature = structure;
    buildProgressionShell(panel, data);
    renderFamilyOffers(panel, data.choices, family);
   }
   patch();
   return true;
  },
  paint() {
   if (!panel) return false;
   paintProgressionArtifacts(panel);
   return true;
  },
 };
}
