import {createUIElement} from './ui/material-components.mjs';
import {useScreenComponents,renderMarkup} from './ui/material-components.mjs';
import {getLanguage} from './locale-state.mjs';
import {compactResource, resourceDescriptors, resourceIconURL} from './resources.mjs';
import {marketBankTitle, renderLoanBank} from './market-loan-bank.mjs';
import {createScrollAnchor} from './ui/scroll-anchor.mjs';

const englishNames = {wood:'Wood', mercury:'Mercury', ore:'Ore', sulfur:'Sulfur', crystal:'Crystal', gems:'Gems', gold:'Gold'};
const words = {
 en:{title:'Marketplace', give:'You give', receive:'You receive', quantity:'Lots', trade:'Exchange', classic:'Classic', close:'Close marketplace', prompt:'Choose two different resources.', shortage:'You cannot afford this exchange.', success:'Exchange completed.', waiting:'Exchanging…', offTurn:'Available on your turn', timeout:'Exchange could not be confirmed.', minus:'Fewer lots', plus:'More lots', max:'Max', total:'Trade total'},
 fr:{title:'Marché', give:'Tu donnes', receive:'Tu reçois', quantity:'Lots', trade:'Échanger', classic:'Classique', close:'Fermer le marché', prompt:'Choisis deux ressources différentes.', shortage:'Tu ne peux pas payer cet échange.', success:'Échange effectué.', waiting:'Échange en cours…', offTurn:'Disponible à ton tour', timeout:'Impossible de confirmer l’échange.', minus:'Moins de lots', plus:'Plus de lots', max:'Max', total:'Total de l’échange'}
};

export function createMarketplace({root, command, refresh}) {
 const playArea = root.querySelector('.mobile-play');
 const panel = document.createElement('section');
 panel.className = 'market-page';
 panel.setAttribute('aria-labelledby','market-title');
 const markup = `<header class="market-header"><img src="./web/h3-theme/resource-gold.png" alt=""><h2 id="market-title"></h2></header>
 <div class="market-sides"><section aria-labelledby="market-give"><h3 id="market-give"></h3><div class="market-grid" data-side="give"></div></section>
 <section aria-labelledby="market-receive"><h3 id="market-receive"></h3><div class="market-grid" data-side="receive"></div></section></div>
 <section class="market-deal"><div class="market-total" role="status" aria-live="polite"></div><div class="market-order"><div class="market-stepper">
 <button type="button" data-market="minus">−</button><input type="number" inputmode="numeric" min="1" step="1"><button type="button" data-market="plus">+</button><button type="button" data-market="max"></button>
 </div></div><footer class="market-view-actions"><button type="button" data-market="classic"></button><button class="primary" type="button" data-market="trade"></button><button class="primary" type="button" data-market="close">← Back</button></footer></section>`;
 const active = () => panel.isConnected;
 const find = s => panel.querySelector(s);
 let amount, total, controls, scrollAnchors;
 const warmedIcons=new Map();
 const warmIcon=url=>{if(!url||warmedIcons.has(url))return;const image=new Image();warmedIcons.set(url,image);image.src=url;image.decode?.().catch(()=>{});};
 for(const resource of resourceDescriptors(Array(7).fill(0)))warmIcon(resourceIconURL(resource));
 let totalKey='';
 let state = {}, give = null, receive = null, lots = 1, classic = false, pending = null, timer, status = '', signature = '';
 let bankOpen = false, bankKey = '';

 function mountPanel() {
  playArea.append(panel);
  renderMarkup(panel,markup);
  useScreenComponents(panel);
  amount = find('input');
  total = find('.market-total');
  scrollAnchors = new Map([...panel.querySelectorAll('[data-side]')].map(side=>[side.dataset.side,createScrollAnchor(side.parentElement)]));
  controls = Object.fromEntries([...panel.querySelectorAll('[data-market]')].map(button=>[button.dataset.market,button]));
  amount.addEventListener('input', updateLots);
  amount.addEventListener('change', restoreLots);
  signature = totalKey = '';
 }
 function unmountPanel() {
  amount.removeEventListener('input', updateLots);
  amount.removeEventListener('change', restoreLots);
  renderMarkup(panel,'');
  panel.remove();
  amount = total = controls = scrollAnchors = undefined;
  bankOpen = false;
  bankKey = '';
 }
 function view() {
  if(state.mode === 'market' && !classic) {
   if(!active()) mountPanel();
  } else if(active()) unmountPanel();
  if(state.mode === 'market') root.dataset.marketView = classic?'classic':'mobile';
  else delete root.dataset.marketView;
 }
 function clearPending() {
  clearTimeout(timer);
  pending = null;
 }
 function terms() {
  const source = resources().find(r=>r.id===give);
  const quote = state.marketQuotes?.find(q=>q[0]===give&&q[1]===receive);
  const max = quote&&source?Math.min(Math.floor(source.value/quote[2]),Math.floor(2147483647/Math.max(quote[2],quote[3]))):0;
  return {quote,max};
 }
 const resources = () => resourceDescriptors(state.resources,state.resourceTypes);
 const resourceName = resource => getLanguage()==='en'?(englishNames[resource.key]||resource.name):resource.name;
 function renderResources(rows) {
  for(const grid of panel.querySelectorAll('.market-grid')) {
   const selling=grid.dataset.side==='give';
   grid.replaceChildren(...rows.map(resource=>{
    const button = createUIElement('button');
    button.type = 'button';
    button.dataset.resourceId = resource.id;
    const url = resourceIconURL(resource,window.goonkAssetURLs);
    warmIcon(url);
    if(url) {
     const icon = document.createElement('img');icon.src=url;icon.alt='';
     button.append(icon);
    }
    const name=document.createElement('span');name.className='market-resource-name';button.append(name);
    if(selling){
     const stock=document.createElement('small');stock.className='market-resource-amount';button.append(stock);
    }
    return button;
   }));
  }
 }
 function render() {
  if(!active())return;
  if(bankOpen&&!state.loanBank){bankOpen=false;mountPanel();}
  if(bankOpen){
   const nextKey=JSON.stringify([state.loanBank,state.turn,getLanguage()]);
   if(nextKey!==bankKey){bankKey=nextKey;renderLoanBank(panel,state,resources(),command);}
   return;
  }
  const bankButton=find('[data-market=loan-bank]');
  if(state.loanBank&&!bankButton){
   const button=createUIElement('button');button.type='button';button.dataset.market='loan-bank';find('.market-header').append(button);
  }else if(!state.loanBank&&bankButton)bankButton.remove();
  const loanLink=find('[data-market=loan-bank]');
  if(loanLink)loanLink.textContent=marketBankTitle();
  const text = words[getLanguage()], rows=resources(), {quote,max}=terms();
  if(max) lots=Math.min(max,Math.max(1,lots));
  const nextSignature = JSON.stringify(rows.map(({id,key,icon,scope})=>[id,key,icon,scope]));
  if(nextSignature!==signature) {signature=nextSignature;renderResources(rows);}
  find('#market-title').textContent=text.title;
  find('#market-give').textContent=text.give;
  find('#market-receive').textContent=text.receive;
  controls.classic.textContent=text.classic;
  controls.close.setAttribute('aria-label',text.close);
  controls.minus.setAttribute('aria-label',text.minus);
  controls.plus.setAttribute('aria-label',text.plus);
  controls.max.textContent=text.max;
  controls.trade.textContent=pending?text.waiting:!state.turn?text.offTurn:text.trade;
  controls.trade.setAttribute('aria-busy',String(Boolean(pending)));
  amount.setAttribute('aria-label',text.quantity);
  amount.max=Math.max(1,max);
  if(document.activeElement!==amount)amount.value=max?lots:'';
  const blocked=!max||Boolean(pending);
  controls.trade.disabled=!state.turn||blocked;
  amount.disabled=blocked;
  controls.minus.disabled=blocked||lots<=1;
  controls.plus.disabled=blocked||lots>=max;
  controls.max.disabled=blocked||lots>=max;
  for(const grid of panel.querySelectorAll('.market-grid')){
   const selling=grid.dataset.side==='give';
   for(const [index,button] of [...grid.children].entries()){
    const resource=rows[index], name=resourceName(resource);
    button.disabled=Boolean(pending)||(selling?resource.id===receive:resource.id===give);
    button.setAttribute('aria-pressed',String(resource.id===(selling?give:receive)));
    if(selling)button.querySelector('.market-resource-amount').textContent=resource.key==='gold'?new Intl.NumberFormat('fr-FR').format(resource.value).replace(/[\u00a0\u202f]/g,' '):compactResource(resource.value);
    button.querySelector('.market-resource-name').textContent=name;
    button.title=selling?`${name} · ${resource.value}`:name;
    button.setAttribute('aria-label',button.title);
   }
  }
  const source=rows.find(r=>r.id===give), target=rows.find(r=>r.id===receive);
  if(status||!quote||!max){
   totalKey='';delete total.dataset.trade;
   total.textContent=status?text[status]:!quote?text.prompt:text.shortage;
  }else{
   const pair=[source,target],urls=pair.map(resource=>resourceIconURL(resource,window.goonkAssetURLs));
   const key=JSON.stringify(pair.map((resource,index)=>[resource.id,resourceName(resource),urls[index]]));
   if(key!==totalKey){
    totalKey=key;total.dataset.trade='true';total.replaceChildren();
    pair.forEach((resource,index)=>{
     if(index){const arrow=document.createElement('span');arrow.textContent='→';arrow.setAttribute('aria-hidden','true');total.append(arrow);}
     const item=document.createElement('span');item.className='market-total-resource';
     const quantity=document.createElement('strong');quantity.className='market-total-value';item.append(quantity);
     const name=resourceName(resource);
     if(urls[index]){const icon=document.createElement('img');icon.src=urls[index];icon.alt=name;icon.title=name;icon.width=26;icon.height=24;item.append(icon);}
     else{const fallback=document.createElement('span');fallback.textContent=name;item.append(fallback);}
     total.append(item);
    });
   }
   const amounts=pair.map((resource,index)=>new Intl.NumberFormat(resource.key==='gold'?'fr-FR':getLanguage()).format(lots*quote[index+2]).replace(/[\u00a0\u202f]/g,' '));
   total.querySelectorAll('.market-total-value').forEach((node,index)=>{if(node.textContent!==amounts[index])node.textContent=amounts[index];});
   total.setAttribute('aria-label',`${text.total}: ${amounts[0]} ${resourceName(source)} → ${amounts[1]} ${resourceName(target)}`);
   return;
  }
  total.removeAttribute('aria-label');
 }
 panel.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||button.disabled)return;
  if(button.dataset.resourceId!==undefined){
   const side=button.closest('[data-side]').dataset.side, id=Number(button.dataset.resourceId);
   if(side==='give')give=id;
   else receive=id;
   lots=1;status='';render();scrollAnchors.get(side).restore();return;
  }
  const {quote,max}=terms();
  switch(button.dataset.market){
   case 'loan-bank': bankOpen=true;bankKey='';break;
   case 'loan-back': bankOpen=false;mountPanel();break;
   case 'classic': classic=true;view();refresh();return;
   case 'close': command(74);return;
   case 'minus': lots--;break;
   case 'plus': lots++;break;
   case 'max': lots=max;break;
   case 'trade': {
    if(!state.turn||pending||!quote||lots<1||lots>max)return;
    const rows=resources();
    pending={give,receive,source:rows.find(r=>r.id===give).value-lots*quote[2],target:rows.find(r=>r.id===receive).value+lots*quote[3]};
    status='waiting';
    scrollAnchors.get('give').begin();
    command(73,give,receive,lots,quote[2],quote[3]);
    timer=setTimeout(()=>{clearPending();status='timeout';render();},4000);
    render();
    scrollAnchors.get('give').restore();
    return;
   }
  }
  render();
 });
 function updateLots(){
  const n=Number(amount.value),{max}=terms();
  if(!Number.isInteger(n)||n<1||n>max){controls.trade.disabled=true;return;}
  lots=n;status='';render();
 }
 function restoreLots(){amount.value=lots;render();}
 window.addEventListener('goonk-language',render);
 return {
  get active(){return active();},
  get classic(){return classic;},
  showMobile(){classic=false;view();render();refresh();},
  update(next){
   const changed=next.mode!==state.mode;
   const repaint=changed||JSON.stringify([next.resources,next.resourceTypes,next.turn,next.marketQuotes,next.loanBank])!==JSON.stringify([state.resources,state.resourceTypes,state.turn,state.marketQuotes,state.loanBank]);
   state=next;
   if(changed){clearPending();give=receive=null;lots=1;classic=false;status='';}
   view();
   if(state.mode!=='market')return;
   if(pending){
    const rows=resources();
    if(rows.find(r=>r.id===pending.give)?.value===pending.source&&rows.find(r=>r.id===pending.receive)?.value===pending.target){
     clearPending();status='success';lots=1;
    }
   }
   if(repaint)render();
  }
 };
}
