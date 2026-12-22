import {createUIField} from './ui/material-components.mjs';
import {createUIElement,detachUIPanel} from './ui/material-components.mjs';
import {renderMarkup,useScreenComponents} from './ui/material-components.mjs';
import {showScenarioPreview} from './scenario-preview.mjs';
import {requestHostedMatch} from './hosted-match-request.mjs';
import {mountHostedCastles} from './hosted-castles.mjs';
import {createHostedCodeCopy} from './hosted-code-copy.mjs';
import {playerBreakdown, scenarioDetails} from './scenario-details.mjs';
import {mountScenarioFilters} from './scenario-filters.mjs';
import {scenarioTitle} from './scenario-title.mjs';

function statusSlot() {
  const host = document.createElement('div');
  host.className = 'hosted-status-slot';
  return host;
}

export function mountHostedMatchCreation(root, open, endpoint, fr, onCreated, onLaunch) {
  if (!endpoint) return;
  const t = (en, french) => fr ? french : en;
  const section = document.createElement('section');
  section.className = 'hosted-match-settings';
  renderMarkup(section,`
    <div class="hosted-match-settings" data-create-form>
      <label><span></span><select data-create-players></select><small data-player-help></small></label>
      <button type="button" class="hosted-scenario-choice" data-create-map data-native-click aria-haspopup="dialog" aria-controls="hosted-map-picker">
        <img src="./web/h3-theme/adventure-map.svg" alt="">
        <span><strong data-create-map-name></strong><small data-create-map-details></small><span data-create-map-label></span></span>
      </button>
      <label data-create-timer-field><span></span><select data-create-timer aria-describedby="hosted-timer-help"></select><small id="hosted-timer-help"></small></label>
      <label class="online-cheats-option"><input type="checkbox" data-create-cheats><span data-create-cheats-label></span></label>
      <div class="hosted-match-settings" data-create-roster>
        <strong></strong><small data-create-roster-count aria-live="polite"></small>
        <div data-create-castles></div>
      </div>
      <button type="button" class="primary" data-create-match="submit"></button>
    </div>
    <div class="hosted-match-settings" data-create-codes></div><p data-create-status role="status"></p>
    <dialog id="hosted-map-picker" class="lobby-picker" data-kind="map" aria-labelledby="hosted-map-title">
      <header><h2 id="hosted-map-title" tabindex="-1" autofocus></h2><button type="button" data-picker-close data-native-click>✕</button></header>
      <div class="lobby-picker-content">
        <label class="lobby-picker-search"><span></span><input type="search"></label>
        <div class="lobby-picker-grid" role="group" aria-labelledby="hosted-map-title"></div>
      </div>
      <footer><button type="button" data-picker-close data-native-click></button></footer>
    </dialog>`);
  const submit = section.querySelector('[data-create-match=submit]');
  const form = section.querySelector('[data-create-form]');
  const loader = statusSlot();
  const players = section.querySelector('[data-create-players]');
  const map = section.querySelector('[data-create-map]');
  const picker = section.querySelector('#hosted-map-picker');
  picker.addEventListener('close', () => map.focus({preventScroll: true}));
  const pickerTitle = picker.querySelector('h2');
  const pickerContent = picker.querySelector('.lobby-picker-content');
  const pickerGrid = picker.querySelector('.lobby-picker-grid');
  const pickerLoading = statusSlot();
  const catalogues = new Map();
  const loadingCatalogues = new Map();
  let loadingPicker = false;
  const filters = mountScenarioFilters(picker, { nativeResetClick: true });
  picker.querySelector('header button').setAttribute('aria-label', t('Close map picker', 'Fermer le choix de carte'));
  picker.querySelector('footer button').textContent = t('← Back', '← Retour');
  picker.querySelector('.lobby-picker-search span').textContent = t('Search maps', 'Chercher une carte');
  const cheats = section.querySelector('[data-create-cheats]');
  section.querySelector('[data-create-cheats-label]').textContent = t('Allow cheats for all players', 'Autoriser la triche pour tous les joueurs');
  const timer = section.querySelector('[data-create-timer]');
  const timerField = timer.closest('label');
  const mapName = section.querySelector('[data-create-map-name]');
  const mapDetails = section.querySelector('[data-create-map-details]');
  const roster = section.querySelector('[data-create-roster]');
  roster.querySelector('strong').textContent = t('Players and starting factions', 'Joueurs et factions de départ');
  const rosterCount = roster.querySelector('[data-create-roster-count]');
  const castles = mountHostedCastles(roster.querySelector('[data-create-castles]'), fr, render);
  const codes = section.querySelector('[data-create-codes]');
  const personalCode = createHostedCodeCopy(fr);
  const status = section.querySelector('[data-create-status]');
  let stage;
  function showStage(next) {
    if (stage === next) return;
    if (stage) detachUIPanel(stage, section);
    stage = next;
    status.before(next);
  }
  function showRoster() {
    if (!selected) detachUIPanel(roster, form);
    else if (!roster.parentNode) submit.before(roster);
  }
  let retry;
  const launch = createUIElement('button');
  launch.type = 'button';
  launch.textContent = t('Launch game', 'Lancer la partie');
  launch.className = 'primary';
  const colors = fr ? ['Rouge', 'Bleu', 'Beige', 'Vert', 'Orange', 'Violet', 'Turquoise', 'Rose'] :
    ['Red', 'Blue', 'Tan', 'Green', 'Orange', 'Purple', 'Teal', 'Pink'];
  submit.textContent = t('Create match and get code', 'Créer la partie et obtenir le code');
  players.previousElementSibling.textContent = t('Total players', 'Nombre total de joueurs');
  section.querySelector('[data-player-help]').textContent = t('Includes humans and computers.', 'Humains et ordinateurs compris.');
  mapName.textContent = t('Choose a map', 'Choisir une carte');
  section.querySelector('[data-create-map-label]').textContent = t('Browse maps ›', 'Parcourir les cartes ›');
  timer.previousElementSibling.textContent = t('Adventure turn timer', 'Chrono du tour sur la carte');
  timer.nextElementSibling.textContent = t('Pauses during battles between players.', 'En pause pendant les combats entre joueurs.');
  players.replaceChildren(...Array.from({length: 7}, (_, index) => new Option(index + 2, index + 2)));
  root.prepend(section);
  useScreenComponents(picker);
  for (const inactive of [timerField, roster]) detachUIPanel(inactive, form);
  for (const inactive of [form, codes]) detachUIPanel(inactive, section);
  let scenarios = [], selected, pending = false, previousRequest, requestBody;
  function render() {
    players.disabled = pending;
    cheats.disabled = pending;
    timer.disabled = pending;
    map.disabled = pending;
    submit.disabled = pending || !selected;
    castles.setPending(pending);
    showRoster();
    if (selected) {
      const humans = castles.humanSeats.length;
      const computers = Number(players.value) - humans;
      rosterCount.textContent = playerBreakdown(humans, computers, fr);
      mapDetails.textContent = scenarioDetails(metadata(selected, humans), fr);
    }
  }
  function showLoading(message) {
    if (!section.isConnected) return;
    if (!loader.parentNode) {
      section.prepend(loader);
      renderMarkup(loader, '<p class="hosted-match-loading hosted-create-loading" data-create-loading role="status"></p>');
    }
    const notice = loader.firstElementChild;
    if (notice.textContent !== message) notice.textContent = message;
  }
  const showServerWait = () => showLoading(t('Waiting for the dedicated server…', 'En attente du serveur dédié…'));
  const request = (path, options, onWait = showServerWait) => requestHostedMatch(new URL('/hosted/matches' + path, endpoint), {
    credentials: 'omit', redirect: 'error', ...options,
  }, onWait);
  function metadata(item, humans) {
    const {players} = item;
    const humanSeats = item.seats?.filter(slot => slot.human).length ?? players;
    const minimum = item.seats?.filter(slot => slot.color === 0 || !slot.computer).length ?? players;
    return {...item, height: item.height ?? item.width, humans: humans ?? humanSeats, humanSeats,
      humanCounts: Array.from({length: humanSeats - minimum + 1}, (_, offset) => humanSeats - offset),
      castleChoices: item.castles?.filter((choices, index) => item.seats?.[index]?.human !== false && choices?.length > 1).length};
  }
  function renderPicker() {
    const items = [...catalogues.values()].flatMap(catalogue => catalogue.scenarios);
    items.sort((left, right) => scenarioTitle(left.name).localeCompare(scenarioTitle(right.name)));
    const rows = items.map(item => {
      const row = createUIElement('button');
      row.type = 'button';
      row.dataset.choiceValue = item.id;
      row.dataset.totalPlayers = item.players;
      row.dataset.nativeClick = '';
      row.setAttribute('aria-pressed', String(item === selected));
      renderMarkup(row,'<img src="./web/h3-theme/adventure-map.svg" alt=""><span class="lobby-choice-copy"><span class="lobby-choice-name"></span><small class="lobby-map-meta"></small></span><span class="lobby-choice-check" aria-hidden="true"></span>');
      showScenarioPreview(row.querySelector('img'),item.id,{catalogueOnly:true});
      const data = metadata(item);
      const details = row.querySelector('.lobby-map-meta');
      row.querySelector('.lobby-choice-name').textContent = scenarioTitle(item.name);
      if (item === selected) row.querySelector('.lobby-choice-check').textContent = '✓';
      return {row, name: scenarioTitle(item.name), map: data, showComposition(humans) {
        const count = filters.compositionFiltered ? humans : item === selected ? castles.humanSeats.length : data.humans;
        details.textContent = scenarioDetails({...data, humans: count}, fr);
      }};
    });
    pickerGrid.replaceChildren(...rows.map(({row}) => row));
    filters.update(rows, {french: fr});
  }
  async function loadCatalogue(total, onWait) {
    if (catalogues.has(total)) return catalogues.get(total);
    if (!loadingCatalogues.has(total)) {
      const loading = request('?players=' + total + '&mixed=1', undefined, onWait).then(async result => {
        if (!result.ok) throw Error('Catalogue unavailable.');
        const catalogue = await result.json();
        if (!Array.isArray(catalogue.scenarios)) throw Error('Invalid catalogue.');
        catalogue.scenarios = catalogue.scenarios.map(item => ({...item, players: total}));
        catalogues.set(total, catalogue);
        return catalogue;
      }).finally(() => loadingCatalogues.delete(total));
      loadingCatalogues.set(total, loading);
    }
    return loadingCatalogues.get(total);
  }
  async function showPicker() {
    pickerTitle.textContent = t('Adventure maps', 'Cartes d’aventure');
    renderPicker();
    picker.showModal();
    pickerContent.scrollTop = 0;
    const missing = [...players.options].map(option => Number(option.value)).filter(total => !catalogues.has(total));
    if (!missing.length || loadingPicker) return;
    loadingPicker = true;
    pickerGrid.before(pickerLoading);
    renderMarkup(pickerLoading, '<p class="hosted-match-loading" data-picker-loading role="status"></p>');
    const notice = pickerLoading.firstElementChild;
    notice.textContent = t('Loading more maps…', 'Chargement des autres cartes…');
    const results = await Promise.allSettled(missing.map(total => loadCatalogue(total, () => {})));
    loadingPicker = false;
    if (results.every(result => result.status === 'fulfilled')) pickerLoading.remove();
    else {
      notice.classList.remove('hosted-match-loading');
      notice.textContent = t('Some maps could not be loaded.', 'Certaines cartes n’ont pas pu être chargées.');
    }
    if (picker.open) renderPicker();
  }
  function showCastles() {
    showScenarioPreview(map.querySelector('img'),selected?.id);
    mapName.textContent = selected ? scenarioTitle(selected.name) : t('Choose a map', 'Choisir une carte');
    if (!selected) mapDetails.textContent = '';
    castles.update(selected);
    render();
  }
  async function listMaps() {
    if (pending) return;
    pending = true;
    showStage(form);
    retry?.remove();
    retry = undefined;
    status.textContent = '';
    showLoading(t('Loading scenarios…', 'Chargement des scénarios…'));
    const waiting = setTimeout(showServerWait, 5000);
    render();
    filters.clear();
    try {
      const catalogue = await loadCatalogue(Number(players.value));
      scenarios = catalogue.scenarios;
      const durations = catalogue.turnMinutes;
      const previousTimer = timer.value;
      if (Array.isArray(durations)) map.after(timerField);
      else detachUIPanel(timerField, form);
      timer.replaceChildren(...(timerField.parentNode ? durations : []).map(minutes => {
        const label = minutes === 0 ? t('No timer', 'Sans chrono') :
          minutes < 1 ? `${minutes * 60} s` : `${minutes} min`;
        return new Option(label, minutes);
      }));
      if ([...timer.options].some(option => option.value === previousTimer)) timer.value = previousTimer;
      const preferred = scenarios.find(item => item.width === 36 && item.castles?.every(choices => choices?.length > 1));
      selected = preferred ?? scenarios[0];
      status.textContent = scenarios.length ? '' : t('No compatible scenario for this player count.', 'Aucune carte compatible avec ce nombre de joueurs.');
    } catch {
      scenarios = [];
      selected = undefined;
      status.textContent = t('Could not load the scenario list.', 'Impossible de charger la liste des scénarios.');
      if (!section.isConnected) return;
      retry = createUIElement('button');
      retry.type = 'button';
      retry.dataset.createMatch = 'retry';
      retry.textContent = t('Retry loading scenarios', 'Réessayer de charger les scénarios');
      status.after(retry);
    } finally {
      clearTimeout(waiting);
      loader.remove();
      pending = false;
      showCastles();
    }
  }
  async function create() {
    if (pending || !selected) return;
    const settings = {players: Number(players.value), scenario: selected.id, cheatsAllowed: cheats.checked,
      ...(selected.seats ? {humanSeats: castles.humanSeats} : {}),
      ...(timerField.parentNode ? {turnMinutes: Number(timer.value)} : {}),
      factions: castles.factions};
    const signature = JSON.stringify(settings);
    if (signature !== previousRequest) {
      // Keep the same draw and request ID if creating the match needs a retry.
      const factions = settings.factions.map((id, seat) => {
        const choices = selected.castles[seat];
        return id === null && choices?.length ? choices[Math.floor(Math.random() * choices.length)].id : id;
      });
      requestBody = JSON.stringify({...settings, factions, requestId: crypto.randomUUID(), codeFormat: 'room'});
      previousRequest = signature;
    }
    pending = true;
    status.textContent = '';
    showLoading(t('Creating the match…', 'Création de la partie…'));
    render();
    try {
      const response = await request('', {method: 'POST', headers: {'Content-Type': 'application/json'},
        body: requestBody});
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        status.textContent = result.error === 'full' ? t('All dedicated slots are in use.', 'Toutes les places de sauvegarde dédiées sont occupées.') :
          result.error === 'rate-limit' ? t('Too many matches were created recently. Try again later.', 'Trop de parties ont été créées récemment. Réessaie plus tard.') :
          t('Could not create the match. Try again.', 'La création a échoué. Réessaie.');
        return;
      }
      const hostToken = result.hostToken ?? result.codes?.[0]?.code;
      const invited = result.roomCode ? [{code: result.roomCode}] : result.codes;
      if (!hostToken || !Array.isArray(invited)) throw Error('Invalid match response.');
      personalCode.setCode(hostToken);
      codes.replaceChildren(...invited.filter(({code}) => code !== hostToken).map(({seat, code}) => {
        const row = document.createElement('label');
        const field = createUIField({type:'text'}), value = field.input;
        const copy = createUIElement('button');
        value.type = 'text';
        value.readOnly = true;
        value.value = code;
        copy.type = 'button';
        copy.dataset.createMatch = 'copy';
        copy.textContent = t('Copy code', 'Copier le code');
        row.append(seat === undefined ? t('Invitation code', 'Code d’invitation') : colors[seat], field.element, copy);
        return row;
      }), launch, personalCode.element);
      showStage(codes);
      const humans = settings.humanSeats?.length ?? settings.players;
      status.textContent = humans === 1 ? t('Your game is ready to launch.', 'Ta partie est prête à être lancée.') : result.roomCode
        ? t('Share this code with your guests and launch the game so they can join.',
          'Partage ce code avec tes invités et lance la partie pour qu’ils puissent rejoindre.')
        : t('Share each invitation code with its player, then launch the game.',
          'Partage son code avec chaque joueur, puis lance la partie.');
      onCreated(result.matchId, hostToken, scenarioTitle(selected.name), humans);
      previousRequest = undefined;
    } catch {
      status.textContent = t('Could not create the match. Try again.', 'La création a échoué. Réessaie.');
    } finally {
      loader.remove();
      pending = false;
      render();
    }
  }
  players.addEventListener('change', () => void listMaps());
  return button => {
    if (button === open) {
      if (stage !== codes && !scenarios.length) void listMaps();
      return true;
    }
    if (!section.contains(button)) return false;
    if (castles.activate(button)) return true;
    if (button === map && !map.disabled) showPicker();
    if (button.hasAttribute('data-picker-close')) picker.close();
    if (button.hasAttribute('data-filter-reset')) filters.reset();
    if (button.hasAttribute('data-choice-value') && picker.open) {
      const choices = catalogues.get(Number(button.dataset.totalPlayers))?.scenarios;
      const choice = choices?.find(item => item.id === button.dataset.choiceValue);
      const humans = choice && filters.compositionFiltered ? filters.matchingHumans(metadata(choice)) : undefined;
      picker.close();
      if (choice) {
        if (choice !== selected) {
          selected = choice;
          players.value = String(choice.players);
          scenarios = catalogues.get(choice.players).scenarios;
          showCastles();
        }
        if (humans !== undefined) castles.setHumanCount(humans);
        status.textContent = '';
        render();
      }
    }
    if (button === submit) void create();
    if (button === retry) void listMaps();
    if (button === launch) {
      launch.disabled = true;
      void onLaunch().finally(() => { launch.disabled = false; });
    }
    if (button === personalCode.button) void personalCode.copy();
    if (button.dataset.createMatch === 'copy') {
      const input = button.previousElementSibling;
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(input.value).then(() => {
        button.textContent = t('Copied', 'Copié');
      }, () => { input.focus(); input.select(); });
      else { input.focus(); input.select(); }
    }
    return true;
  };
}
