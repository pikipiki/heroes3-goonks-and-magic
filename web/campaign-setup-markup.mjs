import { getLanguage } from './locale-state.mjs'
import { escapeUI } from './ui/material-components.mjs'
const progressWords = {
  fr: { done: 'Terminé', locked: 'Verrouillé' },
  en: { done: 'Completed', locked: 'Locked' },
}
const difficultyNames = ['Easy', 'Normal', 'Hard', 'Expert', 'Impossible']
const literalName = (name) => `<bdi translate="no">${escapeUI(name)}</bdi>`
const withoutBraces = (text) => escapeUI(text).replace(/[{}]/g, '')
function progressText({ completed, available }, named) {
  const words = progressWords[named ? getLanguage() : 'en']
  if (completed) return ` · ${words.done}`
  return available ? '' : ` · ${words.locked}`
}
function scenarioOption(scenario, selected) {
  const { id: scenarioId, name = '', available } = scenario
  const named = Boolean(name) && !name.startsWith('map.')
  const label = named ? name : `Scenario ${scenarioId + 1}`
  return `<option value="${scenarioId}" ${named ? 'translate="no"' : ''} ${scenarioId === selected ? 'selected' : ''} ${available ? '' : 'disabled'}>${escapeUI(label)}${progressText(scenario, named)}</option>`
}
function headerMarkup({ name }, mode) {
  const fallback =
    mode === 'campaign-intro' ? 'Campaign introduction' : 'Starting scenario…'
  const back =
    mode === 'campaign-scenario'
      ? '<button data-campaign-back>← Back</button>'
      : ''
  return `<header><div><small>Campaign</small><h1>${name ? literalName(name) : fallback}</h1></div>${back}</header>`
}
const interludeMarkup = (intro) =>
  `<div class="campaign-interlude">${intro ? '<canvas class="campaign-video" aria-label="Campaign introduction"></canvas><p>The introduction is playing. Continue whenever you are ready.</p>' : '<h2>Starting scenario…</h2><p>The engine is preparing the adventure.</p>'}</div>`
const bonusMarkup = ({ id: bonusId, description }, chosen) =>
  `<button data-campaign-bonus="${bonusId}" aria-pressed="${bonusId === chosen}"><canvas width="58" height="64" data-campaign-bonus-preview="${bonusId}" aria-hidden="true"></canvas><span>${withoutBraces(description || `Bonus ${bonusId + 1}`)}</span></button>`
function difficultyMarkup({ chooseDifficulty, difficulty }) {
  if (!chooseDifficulty)
    return `<span>${difficultyNames[difficulty ?? -1] || 'Normal'} · Set by the campaign</span>`
  const options = difficultyNames.map(
    (name, index) =>
      `<option value="${index}" ${index === difficulty ? 'selected' : ''}>${name}</option>`,
  )
  return `<select data-campaign-difficulty>${options.join('')}</select>`
}
function scenarioMarkup(data) {
  const { scenarios, bonuses, scenarioName } = data
  const options = (scenarios || []).map((scenario) =>
    scenarioOption(scenario, data.selected),
  )
  const cards = (bonuses || []).map((bonus) => bonusMarkup(bonus, data.bonus))
  return `<div class="campaign-body"><div class="campaign-regions"><canvas class="campaign-map" aria-label="Campaign regions"></canvas></div><div class="campaign-scroll"><label>Scenario<select data-campaign-scenario-select>${options.join('')}</select></label><h2>${scenarioName ? literalName(scenarioName) : ''}</h2><p class="campaign-description">${withoutBraces(data.scenarioDescription)}</p><h2>Starting bonus</h2><p class="campaign-bonus-help">${cards.length ? 'Choose a bonus to enable the start button.' : 'No starting bonus is required for this scenario.'}</p><div class="campaign-bonuses">${cards.join('')}</div><label>Difficulty${difficultyMarkup(data)}</label></div></div>`
}
function startMarkup(canStart, { starting, waiting }) {
  const ready = canStart
    ? 'Ready to play'
    : 'Select a starting bonus before continuing.'
  const status = waiting ? 'Updating scenario…' : ready
  const disabled = starting || waiting || !canStart
  return `<p role="status">${starting ? 'Starting scenario…' : status}</p><button class="primary" data-campaign-start ${disabled ? 'disabled' : ''} ${starting ? 'aria-busy="true"' : ''}>${starting ? 'Starting scenario…' : 'Start scenario'}</button>`
}
export function campaignMarkup({ campaignScenario, mode }, progress) {
  const data = campaignScenario || {}
  const header = headerMarkup(data, mode)
  if (mode === 'campaign-loading')
    return `${header}${interludeMarkup(false)}<footer><p role="status">Loading the adventure…</p></footer>`
  if (mode === 'campaign-intro')
    return `${header}${interludeMarkup(true)}<footer><button class="primary" data-campaign-continue>Continue →</button></footer>`
  return `${header}${scenarioMarkup(data)}<footer>${startMarkup(data.canStart, progress)}</footer>`
}
