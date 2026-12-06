import {useScreenComponents,renderMarkup} from './ui/material-components.mjs';
import {useModalBoundary} from './ui/modal-boundary.mjs';
import {plainGameText} from './game-text.mjs';
import {getLanguage} from './locale-state.mjs';
import {canCloseTavern} from './native-dialog.mjs';
import heroPortraits from './goonk-hero-portraits-data.mjs';
import {hdCreaturePortrait, paintHDCreature} from './goonk-hd-portraits.mjs';

const escape = value => plainGameText(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

export function createMobileTavern({root, command, pointer}) {
  const play = root.querySelector('.mobile-play');
  let state, panel, signature, portraits = [];

  function mountPanel() {
    panel = document.createElement('section');
    panel.className = 'mobile-tavern';
    panel.setAttribute('aria-labelledby', 'mobile-tavern-title');
    panel.addEventListener('click', handleAction);
    play.append(panel);
  }

  function unmountPanel() {
    panel.removeEventListener('click', handleAction);
    useModalBoundary(panel).setOpen(false);
    panel.remove();
    panel = undefined;
    signature = undefined;
    portraits = [];
  }

  function render() {
    const fr = getLanguage() === 'fr';
    const t = (french, english) => fr ? french : english;
    const tavern = state.tavern || {};
    const heroes = Object.entries(state.tavernHeroes || {});
    const canRecruit = state.turn && tavern.canRecruit;
    const reason = !state.turn ? t('Recrutement disponible à ton tour.', 'You can recruit on your turn.') :
      !canRecruit && heroes.length ? tavern.recruitReason || t('Recrutement indisponible.', 'Recruitment unavailable.') : '';
    const amount = Number.isFinite(tavern.cost) ? new Intl.NumberFormat(fr ? 'fr-FR' : 'en-US').format(tavern.cost) : '';
    const rumorOpen = panel.querySelector('[data-ui-accordion]')?.open;
    const extras = [
      tavern.thievesGuild ? `<button type="button" data-tavern-extra="thievesGuild">${t('Guilde des voleurs', 'Thieves’ Guild')}</button>` : '',
      tavern.invite ? `<button type="button" data-tavern-extra="invite">${t('Inviter un héros', 'Invite a hero')}</button>` : '',
      tavern.rumor ? `<details ${rumorOpen ? 'open' : ''}><summary>${t('Rumeur', 'Rumor')}</summary><p>${escape(tavern.rumor)}</p></details>` : '',
    ].join('');
    renderMarkup(panel,`<header class="tavern-header"><h2 id="mobile-tavern-title">${t('Taverne', 'Tavern')}</h2>
      ${amount ? `<span class="tavern-cost"><img src="./web/h3-theme/resource-gold.png" alt="">${amount} ${t('or par héros', 'gold per hero')}</span>` : ''}
      <button type="button" data-tavern-close aria-label="${t('Fermer la taverne', 'Close tavern')}">✕</button></header>
      <div class="tavern-heroes" aria-label="${t('Héros à recruter', 'Heroes for hire')}">
        ${heroes.map(([index, hero]) => `<article class="tavern-hero">
          <div class="tavern-identity"><canvas width="116" height="128" data-tavern-portrait="${index}" aria-hidden="true"></canvas>
            <div><h3>${escape(hero.name)}</h3><p>${escape(hero.className)}${hero.level ? ` · ${t('Niv.', 'Lv.')} ${hero.level}` : ''}</p></div></div>
          <div class="tavern-actions">
            <button type="button" data-tavern-equipment="${index}" aria-label="${t('Équipement de', 'Equipment of')} ${escape(hero.name)}">${t('Équipement', 'Equipment')}</button>
            <button type="button" class="primary" data-tavern-recruit="${index}" aria-label="${t('Recruter', 'Recruit')} ${escape(hero.name)}" ${canRecruit && Number.isInteger(hero.id) ? '' : 'disabled'}>${t('Recruter', 'Recruit')}</button>
          </div></article>`).join('') || `<p>${t('Aucun héros à recruter.', 'No heroes available for hire.')}</p>`}
      </div>
      ${reason ? `<p class="tavern-status" role="status">${escape(reason)}</p>` : ''}
      ${extras ? `<footer class="tavern-extras">${extras}</footer>` : ''}`);
    portraits = [...panel.querySelectorAll('[data-tavern-portrait]')].map(canvas => ({
      canvas, context: canvas.getContext('2d'), hero: state.tavernHeroes[canvas.dataset.tavernPortrait],
    }));
  }

  function handleAction(event) {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const {tavernEquipment, tavernRecruit, tavernExtra} = button.dataset;
    if (button.hasAttribute('data-tavern-close')) command(40);
    else if (tavernEquipment !== undefined && state.tavernHeroes?.[tavernEquipment]) command(72, Number(tavernEquipment));
    else if (tavernRecruit !== undefined && state.turn && state.tavern?.canRecruit) {
      const hero = state.tavernHeroes?.[tavernRecruit];
      if (Number.isInteger(hero?.id)) command(86, Number(tavernRecruit), hero.id);
    } else if (tavernExtra === 'thievesGuild' || tavernExtra === 'invite') {
      const area = state.tavern?.[tavernExtra];
      if (area) pointer({x: Math.floor(area.x + area.w / 2), y: Math.floor(area.y + area.h / 2)}, 1);
    }
  }

  return {
    update(next) {
      state = next;
      const active = canCloseTavern(next);
      root.toggleAttribute('data-mobile-tavern', active);
      if (!active) {
        if (panel) unmountPanel();
        return;
      }
      if (!panel) mountPanel();
      const key = JSON.stringify([getLanguage(), next.turn, next.tavern, next.tavernHeroes]);
      if (key !== signature) {
        signature = key;
        render();
        useScreenComponents(panel);
      }
    },
    paint(source) {
      if (!panel) return false;
      const scaleX = source.width / 800, scaleY = source.height / 600;
      for (const {canvas, context, hero} of portraits) {
        const {rect} = hero;
        const key = heroPortraits[plainGameText(hero.name)];
        const hd = key && hdCreaturePortrait({key});
        const bounds = canvas.getBoundingClientRect();
        const ratio = window.devicePixelRatio || 1;
        // The CSS box stays unchanged; only the backing store follows the display density.
        const width = Math.max(1, Math.ceil(canvas.clientWidth * ratio));
        const height = Math.max(1, Math.ceil(canvas.clientHeight * ratio));
        if (bounds.width && bounds.height && (canvas.width !== width || canvas.height !== height)) {
          canvas.width = width;
          canvas.height = height;
        }
        canvas.classList.toggle('tavern-identity__portrait--hd', !!hd);
        if (hd) {
          context.clearRect(0, 0, canvas.width, canvas.height);
          paintHDCreature(context, hd, canvas.width, canvas.height);
          continue;
        }
        if (rect?.w > 0 && rect.h > 0) {
          context.drawImage(source, rect.x * scaleX, rect.y * scaleY, rect.w * scaleX, rect.h * scaleY, 0, 0, canvas.width, canvas.height);
        }
      }
      return true;
    },
  };
}
