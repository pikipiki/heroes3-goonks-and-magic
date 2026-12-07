import {createUIElement,useScreenComponents,renderMarkup,restoreMovedActions,escapeUI as escape} from './ui/material-components.mjs';
import {onlineRoomButton as button,onlineRoomEntryMarkup,onlineRoomTitle} from './online-room-entry.mjs';
import {showScenarioPreview} from './scenario-preview.mjs';
import {isVisibleScenario,scenarioTitle} from './scenario-title.mjs';
import {getLanguage} from './locale-state.mjs';
import {scenarioDetails} from './scenario-details.mjs';
import {mountScenarioFilters} from './scenario-filters.mjs';

const turnLimits = [0, 1, 2, 3, 5, 10];

function sendRoomAction(action, id) {
  const module = window.Module;
  if (!module?._vcmiOnlineRoomAction) return;
  const bytes = new TextEncoder().encode(id);
  const pointer = module._malloc(bytes.length);
  if (!pointer) return;
  try {
    module.HEAPU8.set(bytes, pointer);
    module._vcmiOnlineRoomAction(action, pointer, bytes.length);
  } finally {
    module._free(pointer);
  }
}

export function createOnlineLobby(root, command) {
  const panel = document.createElement('section');
  panel.className = 'online-lobby';
  // This panel renders both languages itself; player and scenario names are literal.
  panel.setAttribute('translate', 'no');
  panel.setAttribute('aria-labelledby', 'online-lobby-title');
  const play = root.querySelector('.mobile-play');
  let header, classic, body, footer, title, account;
  let scrollTop = 0;

  function mountPanel() {
    play.append(panel);
    renderMarkup(panel, '<header><div><h2 id="online-lobby-title"></h2><p data-online-account></p></div></header><div class="online-lobby-body"></div><footer class="online-lobby-actions"></footer>');
    header = panel.querySelector('header');
    body = panel.querySelector('.online-lobby-body');
    footer = document.createElement('div');
    footer.className = 'ui-action-group';
    panel.querySelector('footer').append(footer);
    title = header.querySelector('h2');
    account = header.querySelector('[data-online-account]');
  }

  function unmountPanel() {
    scrollTop = body.scrollTop;
    updateClose(false, false);
    renderMarkup(panel, '');
    panel.remove();
    header = classic = body = footer = title = account = scenarioFilters = undefined;
  }
  let closeButton;
  let state = {}, page = '', classicMode = false, sending = '', pendingTimer;
  let limit = 2, privateRoom = true, loadGame = false, roomView = '', pendingScenario;
  const requested = new Map();
  const t = (english, french) => getLanguage() === 'fr' ? french : english;
  const write = (element, html) => {
    if (element.dataset.markup !== html) {
      if (element === footer && classic) {
        restoreMovedActions(footer);
        header.insertBefore(classic, closeButton);
      }
      element.dataset.markup = html;
      renderMarkup(element,html);
    }
  };
  function updateClose(visible, disabled) {
    if (!visible) {
      closeButton?.remove();
      closeButton = undefined;
      return;
    }
    if (!closeButton) {
      closeButton = createUIElement('button');
      closeButton.type = 'button';
      closeButton.dataset.roomAction = 'back';
      closeButton.dataset.uiHeaderClose = 'true';
      closeButton.textContent = '✕';
      header.append(closeButton);
    }
    closeButton.setAttribute('aria-label', t('Close', 'Fermer'));
    closeButton.disabled = disabled;
  }
  function updateClassic(visible) {
    if (!visible) {
      classic?.remove();
      classic = undefined;
      return;
    }
    if (!classic) {
      classic = createUIElement('button');
      classic.type = 'button';
      classic.dataset.roomAction = 'classic';
      header.insertBefore(classic, closeButton);
    }
    classic.textContent = t('Classic view', 'Vue classique');
  }
  function updateNotice(parent, attribute, message) {
    let slot = parent.querySelector(':scope > .online-lobby__notice');
    if (!message) {
      slot?.remove();
      return;
    }
    if (!slot) {
      slot = document.createElement('div');
      slot.className = 'online-lobby__notice';
      parent.append(slot);
    }
    write(slot, `<p ${attribute}>${escape(message)}</p>`);
  }

  function filterPlayers() {
    const search = body.querySelector('input');
    const query = search.value.trim().toLocaleLowerCase();
    let found = false;
    for (const row of body.querySelectorAll('[data-invite-name]')) {
      row.hidden = !row.dataset.inviteName.toLocaleLowerCase().includes(query);
      found ||= !row.hidden;
    }
    updateNotice(search.closest('section'), 'data-no-players', found ? '' :
      t('No matching players online.', 'Aucun joueur en ligne ne correspond.'));
  }

  let defaultScenario = false;
  let scenarioFilters;
  function renderScenarios() {
    const humans = state.onlineRoomLimit;
    const fr = getLanguage() === 'fr';
    const scenarios = (state.onlineScenarios || []).filter(isVisibleScenario).map(map => ({
      ...map, humans, castleChoices: map.humanCastleChoices,
    }));
    const list = body.querySelector('[data-online-scenarios]');
    scenarioFilters.setCatalogueLoading(!!state.mapsLoading && !scenarios.length);
    const markup = scenarios.map(map => button(scenarioTitle(map.name), 'choose-scenario', {
      details: scenarioDetails(map, fr), id: String(map.index),
      pressed: map.index === state.onlineScenarioIndex, disabled: !!sending,
    })).join('');
    if (markup !== list.dataset.markup) {
      write(list, markup);
      for(const [index,row]of [...list.children].entries()){const map=scenarios[index];if(map?.index===state.onlineScenarioIndex){const image=document.createElement('img');image.width=image.height=80;image.alt='';row.prepend(image);showScenarioPreview(image,map.path);}}
      scenarioFilters.update([...list.children].map((row, index) => ({row, map: scenarios[index]})), {french: fr});
    }
    updateNotice(body, 'data-online-scenario-loading role="status"', state.mapsLoading
      ? t('Loading scenarios…', 'Chargement des scénarios…') : '');
  }

  function render() {
    const active = Boolean(page) && !classicMode;
    root.toggleAttribute('data-mobile-online', active);
    const mounted = panel.parentElement === play;
    if (!active) {
      if (mounted) unmountPanel();
      return;
    }
    if (!mounted) mountPanel();
    const view = page === 'match' && roomView ? roomView : page;
    updateClose(view !== 'invite' && view !== 'scenario', view === 'create' && Boolean(state.onlineCreating || sending));
    panel.dataset.onlineView = view;
    title.textContent = onlineRoomTitle(view, t);
    account.textContent = state.onlineAccount || '';
    updateClassic(view !== 'invite' && view !== 'scenario' && !sending && !state.onlineCreating);
    if (['browser','create','preview'].includes(view)) {
      const markup = onlineRoomEntryMarkup(view, {state, translate:t, sending, limit, privateRoom, loadGame});
      write(body, markup.body);
      write(footer, markup.footer);
    } else if (view === 'invite') {
      if (!body.querySelector('[data-online-player-search]')) {
        write(body, `<section><label>${t('Find a player', 'Chercher un joueur')}<input type="search" data-online-player-search autocomplete="off"></label>
          <div class="online-list" data-online-players></div></section>`);
      }
      const list = body.querySelector('[data-online-players]');
      const candidates = (state.onlineInviteCandidates || []).filter(player => !state.onlinePlayers?.includes(player.name));
      write(list, candidates.map(player => {
        const pending = (requested.get(player.id) || 0) > Date.now();
        const status = player.invited ? t('Invited', 'Invité') : pending ? t('Sending…', 'Envoi…') : '';
        return `<div data-invite-name="${escape(player.name)}">${button(
          status ? `${player.name} · ${status}` : player.name,
          'send-invite', {id:player.id, disabled:player.invited || pending}
        )}</div>`;
      }).join(''));
      filterPlayers();
      write(footer, button(t('Back to room', 'Retour au salon'), 'room'));
    } else if (view === 'scenario') {
      if (!body.querySelector('[data-online-scenario-search]')) {
        write(body, `<label>${t('Search maps', 'Chercher une carte')}<input type="search" data-online-scenario-search></label>
          <div class="online-list" data-online-scenarios></div>`);
        scenarioFilters = mountScenarioFilters(body);
      }
      renderScenarios();
      write(footer, button(t('Back to room', 'Retour au salon'), 'room', {disabled: !!sending}));
    } else {
      const count = state.onlinePlayerCount || 0;
      const limitLabel = state.onlineRoomLimit ? `${count}/${state.onlineRoomLimit}` : String(count);
      const minutes = state.onlineTurnMinutes || 0;
      write(body, `<section><h3>${t('Players in the room', 'Joueurs dans le salon')} · ${limitLabel}</h3>
        ${state.onlinePlayers?.length ? `<ul>${state.onlinePlayers.map(name => `<li>${escape(name)}</li>`).join('')}</ul>` : ''}
        ${count < 2 ? `<p>${t('Waiting for another player to join.', 'En attente d’un autre joueur.')}</p>` : ''}
        ${state.onlineHost ? button(t('Invite players', 'Inviter des joueurs'), 'invite') : ''}</section>
        <section><h3>${t('Scenario', 'Scénario')}</h3><p>${escape(scenarioTitle(state.selectedMap) || t('No scenario selected.', 'Aucun scénario sélectionné.'))}</p>
        ${state.onlineFactions?.length > 1 ? `<label>${t('Your castle', 'Ton château')}<select data-online-faction>${(state.onlineRandomFaction ? [{id:-1,name:t('Random','Aléatoire')}] : []).concat(state.onlineFactions).map(faction => `<option value="${faction.id}"${faction.id===state.onlineFaction?' selected':''}>${escape(faction.name)}</option>`).join('')}</select></label>` : ''}
        ${state.onlineHost && !state.onlineLoading ? `<div class="online-pair">${button(t('Choose a scenario', 'Choisir un scénario'), 'scenario', {disabled: !state.onlineRoomLimit})}${button(`${t('Turn timer', 'Chrono')} · ${minutes ? minutes + ' min' : t('Off', 'Désactivé')}`, 'timer', {disabled:!state.selectedMap})}</div>` : ''}
        <label class="online-cheats-option"><input type="checkbox" data-online-cheats ${state.onlineCheatsAllowed ? 'checked' : ''} ${!state.onlineHost || state.onlineLoading ? 'disabled' : ''}>${t('Allow cheats', 'Autoriser la triche')}</label>
        ${state.onlineHost && state.onlineLoading && state.onlineSaveAvailable ? button(t('Last online save', 'Dernière sauvegarde en ligne'), 'save') : ''}</section>`);
      const canStart = pendingScenario === undefined && count >= 2 && !!state.selectedMap && (state.onlineLoading ? state.onlineCanResume : state.onlineScenarioFits !== false);
      write(footer, state.onlineHost ? button(
        sending ? t('Starting…', 'Démarrage…') : state.onlineLoading ? t('Resume game', 'Reprendre') : t('Start game', 'Commencer'),
        'start', {primary:true, disabled:!canStart || !!sending}
      ) : `<p>${t('Waiting for the host to start.', 'En attente du lancement par l’hôte.')}</p>`);
    }
    if (!mounted) {
      body.scrollTop = scrollTop;
      useScreenComponents(panel);
    }
  }

  function begin(action, ...args) {
    sending = action;
    render();
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => { sending = ''; render(); }, 6000);
    command(...args);
  }

  function openScenarios() {
    if (page !== 'match' || !state.onlineHost || state.onlineLoading || !state.onlineRoomLimit) return;
    classicMode = false;
    roomView = 'scenario';
    render();
    body.scrollTop = 0;
  }

  panel.addEventListener('click', event => {
    const target = event.target.closest('[data-room-action]');
    if (panel.parentElement !== play || !target || target.disabled) return;
    const {roomAction: action, roomId: id} = target.dataset;
    switch (action) {
      case 'classic': classicMode = true; render(); break;
      case 'back': command(0); break;
      case 'create': command(81); break;
      case 'limit': limit = Number(id); render(); break;
      case 'private': case 'public': privateRoom = action === 'private'; render(); break;
      case 'new': case 'load': loadGame = action === 'load'; render(); break;
      case 'confirm-room': begin(action, 82, limit, Number(privateRoom), Number(loadGame)); break;
      case 'preview': sendRoomAction(0, id); break;
      case 'join': begin(action, 83); break;
      case 'invite': case 'room': roomView = action === 'invite' ? action : ''; render(); body.scrollTop = 0; break;
      case 'send-invite': requested.set(id, Date.now() + 6000); sendRoomAction(1, id); render(); break;
      case 'scenario': openScenarios(); break;
      case 'choose-scenario': {
        const index = Number(id);
        defaultScenario = true;
        if (index === state.onlineScenarioIndex) { roomView = ''; render(); break; }
        pendingScenario = index;
        begin(action, 84, index);
        break;
      }
      case 'timer': command(79, turnLimits[(turnLimits.indexOf(state.onlineTurnMinutes || 0) + 1) % turnLimits.length]); break;
      case 'save': command(80); break;
      case 'start': begin(action, 22); break;
    }
  });

  panel.addEventListener('input', event => {
    if (event.target.matches('[data-online-player-search]')) filterPlayers();
  });

  panel.addEventListener('change', event => {
    if (event.target.matches('[data-online-faction]')) command(37, Number(event.target.value));
    if (event.target.matches('[data-online-cheats]') && state.onlineHost && !state.onlineLoading) command(97, event.target.checked ? 1 : 0);
  });
  return {
    get active() { return panel.parentElement === play; },
    get classic() { return classicMode && !!page; },
    show() { classicMode = false; render(); },
    openScenarios,
    update(next) {
      state = next;
      const newPage = next.mode === 'online-lobby' && window.Module?._vcmiOnlineRoomAction ? next.onlinePage || '' : '';
      if (newPage !== page) {
        clearTimeout(pendingTimer);
        sending = '';
        roomView = '';
        pendingScenario = undefined;
        defaultScenario = false;
        requested.clear();
        if (!newPage) classicMode = false;
        if (newPage === 'create') { limit = 2; privateRoom = true; loadGame = false; }
        page = newPage;
        if (body) body.scrollTop = 0;
        scrollTop = 0;
      }
      if (pendingScenario !== undefined && pendingScenario === next.onlineScenarioIndex) {
        clearTimeout(pendingTimer);
        sending = roomView = '';
        pendingScenario = undefined;
      }
      if (page === 'match' && next.onlineHost && !next.onlineLoading && !defaultScenario && next.onlineRoomLimit) {
        const visible = (next.onlineScenarios || []).filter(isVisibleScenario);
        const preferred = visible.find(map => map.width === 36 && map.castleChoice);
        if (preferred || !next.mapsLoading) {
          defaultScenario = true;
          const chosen = preferred || ((!next.onlineScenarioFits || !isVisibleScenario({name:next.selectedMap})) && visible[0]);
          if (chosen && chosen.index !== next.onlineScenarioIndex) {
            pendingScenario = chosen.index;
            command(84, chosen.index);
          }
        }
      }
      render();
    }
  };
}
