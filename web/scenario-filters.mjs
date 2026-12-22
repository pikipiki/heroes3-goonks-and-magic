import {createMaterialSelects,createUIElement,detachUIPanel,renderMarkup} from './ui/material-components.mjs';
import {scenarioSize} from './scenario-details.mjs';

const standardSizes = ['S', 'M', 'L', 'XL', 'H', 'XH', 'G'];
const searchKey = text => text.toLocaleLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

const inactiveField = {value: ''};
const inactiveFields = {
  size: inactiveField, players: inactiveField, humans: inactiveField,
  computers: inactiveField, faction: inactiveField,
};

function mountNativeRows(list) {
  const owner = document.createComment('rows');
  list.after(owner);
  return {
    show(rows, matches) {
      const visible = new Set(matches);
      let next = list.firstChild;
      for (const entry of rows) {
        const {row} = entry;
        if (row === next) next = row.nextSibling;
        if (!visible.has(entry)) detachUIPanel(row, owner);
        else if (row.parentNode !== list) list.insertBefore(row, next);
      }
    },
    release() {
      owner.remove();
    },
  };
}

function createFilterPanel(search, apply) {
  const panel = document.createElement('div');
  panel.className = 'scenario-filters';
  search.closest('label').after(panel);
  renderMarkup(panel,`
    <details data-ui-accordion class="scenario-filter-disclosure">
      <summary data-filter-summary></summary>
      <div class="scenario-filter-fields">
        <label><span></span><select data-filter="humans"></select></label>
        <label><span></span><select data-filter="computers"></select></label>
        <label><span></span><select data-filter="size"></select></label>
        <label><span></span><select data-filter="players"></select></label>
        <label><span></span><select data-filter="faction"></select></label>
      </div>
    </details>
    <div class="scenario-filter-status"><span role="status"></span></div>`);
  panel.addEventListener('change', apply);
  return {
    panel,
    summary: panel.querySelector('[data-ui-accordion-summary]'),
    count: panel.querySelector('[role=status]'),
    fields: Object.fromEntries([...panel.querySelectorAll('select')].map(field => [field.dataset.filter, field])),
    selects: createMaterialSelects(panel),
  };
}

export function mountScenarioFilters(root, { nativeResetClick = false } = {}) {
  const search = root.querySelector('input[type=search]');
  const list = root.querySelector('.lobby-picker-grid,[data-online-scenarios]');
  const countsFor = map => map.humanCounts ?? (Number.isInteger(map.humans) ? [map.humans] : []);
  let rows = [], shown, showRows, nativeRows, frenchLanguage = false, controls, reset = null;
  let visibleCount, catalogueLoading = false, emptyStatus;
  const translate = (english, french) => frenchLanguage ? french : english;
  const currentFields = () => controls?.fields ?? inactiveFields;

  function apply() {
    controls?.selects.update();
    const {size, players, humans, computers, faction} = currentFields();
    const query = searchKey(search.value.trim());
    const matches = [];
    for (const entry of rows) {
      const {name, map, showComposition} = entry;
      const humanCount = matchingHumans(map);
      const match = name.includes(query) &&
        (!size.value || size.value === scenarioSize(map)) &&
        (!players.value || Number(players.value) === map.players) &&
        ((!humans.value && !computers.value) || humanCount !== undefined) &&
        (!faction.value || faction.value === (map.castleChoices > 0 ? 'choice' : map.castleChoices === 0 ? 'fixed' : ''));
      if (match) {
        matches.push(entry);
        showComposition?.(humanCount);
      }
    }
    if (matches.length !== shown?.length || matches.some((entry, index) => entry !== shown[index])) {
      shown = matches;
      showRows?.(matches);
    }
    const visible = matches.length;
    visibleCount = visible;
    renderEmptyStatus();
    if (controls) updateFilterStatus(query, visible);
  }

  function renderEmptyStatus() {
    if (visibleCount !== 0 || catalogueLoading) {
      emptyStatus?.remove();
      emptyStatus = undefined;
      return;
    }
    if (!emptyStatus) {
      emptyStatus = document.createElement('div');
      list.after(emptyStatus);
    }
    const text = controls
      ? translate('No maps match your filters.', 'Aucune carte ne correspond à ces filtres.')
      : translate('No matching choices.', 'Aucun choix correspondant.');
    if (emptyStatus.textContent !== text) {
      renderMarkup(emptyStatus, `<p class="lobby-picker-empty">${text}</p>`);
    }
  }

  function updateFilterStatus(query, visible) {
    const {summary, count, fields} = controls;
    const active = Object.values(fields).filter(select => select.value).length;
    summary.querySelector('[data-ui-accordion-label]').textContent = translate('Filters', 'Filtres') + (active ? ` (${active})` : '');
    count.textContent = frenchLanguage ? `${visible} ${visible === 1 ? 'carte' : 'cartes'}` : `${visible} ${visible === 1 ? 'map' : 'maps'}`;
    if (active || query) {
      if (!reset) {
        reset = createUIElement('button');
        reset.dataset.filterReset = '';
        if (nativeResetClick) reset.dataset.nativeClick = '';
        reset.addEventListener('click', resetFilters);
        count.parentElement.append(reset);
      }
      const label = translate('Reset', 'Réinitialiser');
      if (reset.textContent !== label) reset.textContent = label;
    } else if (reset) {
      removeReset();
    }
  }

  function removeReset() {
    reset.removeEventListener('click', resetFilters);
    reset.remove();
    reset = null;
  }

  function matchingHumans(map) {
    const {humans, computers} = currentFields();
    return countsFor(map).find(value =>
      (!humans.value || Number(humans.value) === value) &&
      (!computers.value || Number(computers.value) === map.players - value));
  }

  function countOptions(values) {
    return [...new Set(values.filter(Number.isInteger))].sort((first, second) => first - second).map(value => [value, value]);
  }

  function setOptions(select, label, options) {
    const defaultLabel = translate('Any', 'Indifférent');
    const key = JSON.stringify([label, defaultLabel, options]);
    if (select.dataset.options === key) return;
    const selected = select.value;
    select.dataset.options = key;
    select.previousElementSibling.textContent = label;
    select.replaceChildren(new Option(defaultLabel, ''), ...options.map(([value, text]) => new Option(text, value)));
    select.value = options.some(([value]) => String(value) === selected) ? selected : '';
  }

  function clear() {
    search.value = '';
    if (controls) for (const field of Object.values(controls.fields)) field.value = '';
    apply();
  }
  function resetFilters() {
    clear();
    controls.summary.focus({preventScroll: true});
  }
  search.addEventListener('input', apply);

  return {
    clear,
    matchingHumans,
    get compositionFiltered() {
      const {humans, computers} = currentFields();
      return Boolean(humans.value || computers.value);
    },
    reset: resetFilters,
    setCatalogueLoading(loading) {
      catalogueLoading = loading;
      renderEmptyStatus();
    },
    update(entries, {french = false, enabled = true, show} = {}) {
      frenchLanguage = french;
      rows = entries.map(({name, map = {}, ...entry}) => ({
        ...entry, map, name: searchKey(name),
      }));
      shown = undefined;
      nativeRows?.release();
      nativeRows = show ? undefined : mountNativeRows(list);
      showRows = show ?? (matches => nativeRows.show(rows, matches));
      if (!enabled) {
        if (controls) {
          controls.selects.close();
          controls.panel.removeEventListener('change', apply);
          controls.panel.remove();
          controls = undefined;
        }
        if (reset) removeReset();
        clear();
        return;
      }
      controls ??= createFilterPanel(search, apply);
      const {size, players, humans, computers, faction} = controls.fields;
      const sizes = [...new Set(rows.map(({map}) => scenarioSize(map)).filter(Boolean))];
      const ordered = standardSizes.filter(value => sizes.includes(value)).concat(sizes.filter(value => !standardSizes.includes(value)));
      setOptions(size, translate('Size', 'Taille'), ordered.map(value => [value, value]));
      setOptions(players, translate('Players', 'Joueurs'), countOptions(rows.map(({map}) => map.players)));
      setOptions(humans, translate('Humans', 'Humains'), countOptions(rows.flatMap(({map}) => countsFor(map))));
      setOptions(computers, translate('Computers', 'Ordinateurs'),
        countOptions(rows.flatMap(({map}) => countsFor(map).map(value => map.players - value))));
      setOptions(faction, 'Faction', [['choice', translate('Choice', 'Au choix')], ['fixed', translate('Fixed', 'Imposée')]]);
      apply();
    },
  };
}
