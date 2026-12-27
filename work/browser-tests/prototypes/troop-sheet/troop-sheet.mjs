import {
  buttonMarkup,
  renderPreparedNodes,
  screenHeaderMarkup,
  statGridMarkup,
  useRadarChart,
} from '/web/ui/material-components.mjs'
import { localeSession } from '/web/locale-state.mjs'

import { copy, descriptionMarkup, language } from './troop-sheet-copy.mjs'

import {
  currentRank,
  experience,
  formatExperience,
  maxRank,
  milestones,
  nextThreshold,
  stats,
  thresholds,
} from './troop-sheet-data.mjs'

localeSession.language = language
document.documentElement.lang = language
document.title = 'Prototype · ' + copy.sheet

const root = document.querySelector('#troop-prototype')
const sideBySide = matchMedia(
  '(orientation: landscape) and (min-width: 480px), (min-width: 850px)',
)
const tabs = [
  { key: 'stats', label: copy.stats },
  { key: 'description', label: copy.description },
]
let disposeRadar
let activeTab = 'stats'
let selectedRank = currentRank

function mountPrototypeFixture(host, markup, options) {
  const range = host.ownerDocument.createRange()
  range.selectNodeContents(host)
  renderPreparedNodes(
    host,
    range.createContextualFragment(markup).childNodes,
    options,
  )
}

function experienceMarkup() {
  return `<section class="troop-sheet__rank" aria-labelledby="troop-rank">
    <div class="troop-sheet__progress">
      <div class="troop-sheet__rank-head">
        <h3 id="troop-rank">${copy.experience}</h3>
        <span class="troop-sheet__current-rank">${copy.rank} ${currentRank} / ${maxRank}</span>
      </div>
      <div class="troop-sheet__xp">
        <span id="troop-experience-label">${copy.untilRank} ${currentRank + 1}</span>
        <span>${formatExperience(nextThreshold - experience)} ${copy.remaining}</span>
        <progress value="${experience - thresholds[currentRank]}" max="${nextThreshold - thresholds[currentRank]}"
          aria-labelledby="troop-experience-label"
          aria-valuetext="${formatExperience(experience)} ${copy.perCreature} / ${formatExperience(nextThreshold)}"></progress>
        <p class="troop-sheet__muted">${formatExperience(experience)} / ${formatExperience(nextThreshold)} ${copy.perCreature}</p>
      </div>
    </div>
    <figure class="troop-sheet__forces">
      <figcaption>${copy.strengths}</figcaption>
      <div class="troop-sheet__radar" data-troop-radar></div>
      <p class="troop-sheet__radar-legend">
        <span>${copy.rank} ${currentRank} ${copy.current}</span>
        <span data-radar-preview></span>
      </p>
    </figure>
    <div class="troop-sheet__projection">
      <label id="troop-slider-label" for="troop-rank-slider">${copy.slider}</label>
      <input type="range" min="0" max="${maxRank}" value="${selectedRank}" step="1"
        id="troop-rank-slider" aria-labelledby="troop-slider-label">
      <div class="troop-sheet__range-labels" aria-hidden="true">
        <span>${copy.rank} 0</span><span>${copy.rank} ${maxRank}</span>
      </div>
      <div class="troop-sheet__gain" aria-live="polite" aria-atomic="true">
        <strong data-rank-title></strong>
        <p data-rank-effects></p>
      </div>
    </div>
  </section>`
}

function artworkMarkup() {
  return `<figure class="troop-sheet__art">
    <img src="/portrait.png" alt="${copy.artwork}">
  </figure>`
}

function statsMarkup() {
  return `<div class="troop-sheet__overview">
    ${sideBySide.matches ? '' : artworkMarkup()}
    <section class="troop-sheet__numbers" aria-labelledby="troop-stats">
      <h3 id="troop-stats">${copy.currentStats}</h3>
      ${statGridMarkup(stats, { label: copy.currentStats })}
    </section>
    ${experienceMarkup()}
  </div>`
}

function tabsMarkup() {
  return `<nav class="troop-sheet__tabs" data-ui-tabs aria-label="${copy.sheet}">
    ${tabs
      .map(
        ({
          key,
          label,
        }) => `<button type="button" id="troop-tab-${key}" aria-controls="troop-tab-panel"
        aria-pressed="${key === activeTab}" data-troop-tab="${key}">${label}</button>`,
      )
      .join('')}
  </nav>`
}

function sheetMarkup() {
  return `<article class="troop-sheet" aria-labelledby="troop-title">
    ${screenHeaderMarkup({
      title: copy.title,
      titleId: 'troop-title',
      subtitle: copy.subtitle,
      closeAttributes: 'data-close-sheet',
    })}
    <div class="troop-sheet__stage" data-stage></div>
    ${tabsMarkup()}
    <div class="troop-sheet__workspace" id="troop-tab-panel" role="tabpanel" tabindex="0"></div>
  </article>`
}

function rankEffects(rank) {
  const historical = rank <= currentRank
  return milestones.filter(({ rank: milestone }) =>
    historical
      ? milestone <= rank
      : milestone > currentRank && milestone <= rank,
  )
}

function rankBonus(effects, key) {
  return effects.reduce(
    (total, { stat, amount }) => (stat === key ? total + amount : total),
    0,
  )
}

function showRadar(rank, effects) {
  const host = root.querySelector('[data-troop-radar]')
  const currentEffects = rankEffects(currentRank)
  const current = stats.map(({ value, average }) => average ?? value)
  const series = [
    {
      id: 'current',
      label: `${copy.rank} ${currentRank} ${copy.current}`,
      color: '#f8d575',
      data: current,
      fillArea: true,
    },
  ]
  root.querySelector('[data-radar-preview]').textContent =
    rank === currentRank ? '' : `${copy.rank} ${rank} ${copy.selected}`
  if (rank !== currentRank) {
    const data = stats.map(({ key }, index) => {
      const currentBonus =
        rank < currentRank ? rankBonus(currentEffects, key) : 0
      return current[index] + rankBonus(effects, key) - currentBonus
    })
    series.push({
      id: 'preview',
      label: `${copy.rank} ${rank}`,
      color: '#b2ec72',
      data,
    })
  }
  disposeRadar = useRadarChart(host, {
    metrics: stats.map(({ name, max }) => ({
      name: name === copy.health ? copy.healthShort : name,
      min: 0,
      max,
    })),
    series,
    label: copy.strengthsLabel,
  })
}

function showRank(rank) {
  const effects = rankEffects(rank)
  const current = rank === currentRank
  const future = rank > currentRank
  const powerLabels = effects.flatMap(({ power }) => (power ? [power] : []))
  const differences = []
  const badges = root.querySelectorAll('.troop-sheet__delta')
  stats.forEach(({ key, name }, index) => {
    const total = rankBonus(effects, key)
    badges[index].textContent = total ? `+${total}` : ''
    if (total) differences.push(`${name} +${total}`)
  })
  const label = current ? copy.current : future ? copy.preview : copy.achieved
  const threshold = future
    ? `${formatExperience(thresholds[rank] - experience)} ${copy.remaining}`
    : `${copy.threshold} ${formatExperience(thresholds[rank])}`
  const statLabel = current
    ? copy.included
    : future
      ? copy.expected
      : copy.previous
  const detail = differences.length ? statLabel : copy.noBonus
  const power = powerLabels.length
    ? ` ${copy.power} · ${powerLabels.join(', ')}.`
    : ''
  root.querySelector('[data-rank-title]').textContent =
    `${copy.rank} ${rank} · ${label} · ${threshold}`
  root.querySelector('[data-rank-effects]').textContent = detail + power
  root
    .querySelector('#troop-rank-slider')
    .setAttribute(
      'aria-valuetext',
      [`${copy.rank} ${rank} ${label}`, ...differences, ...powerLabels].join(
        ', ',
      ),
    )
  showRadar(rank, effects)
}

function renderTab() {
  disposeRadar?.()
  disposeRadar = undefined
  const panel = root.querySelector('#troop-tab-panel')
  panel.setAttribute('aria-labelledby', `troop-tab-${activeTab}`)
  mountPrototypeFixture(
    panel,
    activeTab === 'stats' ? statsMarkup() : descriptionMarkup(),
  )
  panel.scrollTop = 0
  if (activeTab !== 'stats') return
  for (const cell of panel.querySelectorAll('.ui-stat-grid dd')) {
    const delta = document.createElement('span')
    delta.className = 'troop-sheet__delta'
    delta.setAttribute('aria-hidden', 'true')
    cell.append(delta)
  }
  showRank(selectedRank)
}

function renderStage() {
  mountPrototypeFixture(
    root.querySelector('[data-stage]'),
    sideBySide.matches ? artworkMarkup() : '',
  )
}

function showSheet() {
  activeTab = 'stats'
  selectedRank = currentRank
  mountPrototypeFixture(root, sheetMarkup())
  renderStage()
  renderTab()
}

function closeSheet() {
  disposeRadar?.()
  disposeRadar = undefined
  mountPrototypeFixture(root.querySelector('[data-stage]'), '')
  mountPrototypeFixture(root.querySelector('#troop-tab-panel'), '')
  mountPrototypeFixture(
    root,
    `<div class="troop-sheet__closed">${buttonMarkup({
      label: copy.open,
      attributes: 'data-open-sheet',
    })}</div>`,
  )
  root.querySelector('[data-open-sheet]').focus()
}

sideBySide.addEventListener('change', () => {
  if (!root.querySelector('[data-stage]')) return
  renderStage()
  if (activeTab === 'stats') renderTab()
})

root.addEventListener('input', (event) => {
  if (event.target.id !== 'troop-rank-slider') return
  selectedRank = Number(event.target.value)
  showRank(selectedRank)
})

root.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-troop-tab]')
  if (tab && tab.dataset.troopTab !== activeTab) {
    activeTab = tab.dataset.troopTab
    renderTab()
  }
  if (event.target.closest('[data-close-sheet]')) closeSheet()
  if (event.target.closest('[data-open-sheet]')) {
    showSheet()
    root.querySelector('[data-close-sheet]').focus()
  }
})
showSheet()
