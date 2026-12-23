const cyrillicDecoder = new TextDecoder('windows-1251');

export function scenarioTitle(title = '') {
  // Some legacy maps store Russian titles in Windows-1251 without marking
  // the encoding. The engine exposes those bytes as Latin-1 characters.
  if (/[\u0400-\u04ff]/.test(title) || !/[\u00c0-\u00ff]{5}/.test(title)) return title;
  return title.replace(/[\u00c0-\u00ff]+/g, word =>
    cyrillicDecoder.decode(Uint8Array.from(word, letter => letter.charCodeAt(0))));
}

const hiddenGoonkScenarios = new Set(['000 - Château Goonk', 'Goonks', 'Goonks Online']);

export function isVisibleScenario(map) {
  return !hiddenGoonkScenarios.has(map.name);
}

export function savedGameTitle(save) {
  return save?.scenario ? `${scenarioTitle(save.scenario)} · ${save.name}` : save?.name || '';
}

export function selectionTitle({mode, customMap}, item, fallback = '') {
  if (customMap) return {scenario: '', detail: fallback};
  if (mode !== 'load') return {scenario: scenarioTitle(item?.name ?? fallback), detail: ''};
  if (!item?.scenario) return {scenario: '', detail: item?.name || fallback};
  return {scenario: scenarioTitle(item.scenario), detail: ` · ${item.name}`};
}

export function writeSelectionTitle(node, {scenario, detail}, suffix = '') {
  const name = document.createElement('bdi');
  name.setAttribute('translate', 'no');
  name.textContent = scenario;
  node.replaceChildren(...(scenario ? [name] : []), detail + suffix);
}
