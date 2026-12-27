import {
  buttonMarkup,
  renderPreparedNodes,
  useRadarChart,
} from '/web/ui/material-components.mjs'
import { localeSession } from '/web/locale-state.mjs'
import { syncMaterialFields } from '/web/ui/mui-runtime.mjs'
import { copy, language, text } from '../troop-sheet-copy.mjs'
import {
  currentRank,
  experience,
  formatExperience,
  milestones,
  stats,
  thresholds,
} from '../troop-sheet-data.mjs'
import {
  approaches,
  chapterMarkup,
  compareMarkup,
  shellMarkup,
  tabsMarkup,
} from './layouts.mjs'

localeSession.language = language
document.documentElement.lang = language
document.title = text(
  'Fiches de troupe · Trois prototypes',
  'Troop sheets · Three prototypes',
)

const root = document.querySelector('#troop-lab')
const url = new URL(location.href)
const requested = url.searchParams.get('vue')
let variant = Object.hasOwn(approaches, requested) ? requested : 'portrait'
let selectedRank = currentRank
let chapter = 'profile'
let storyOpen = false
let disposeRadar

function mountPrototypeFixture(host, markup, options) {
  const range = host.ownerDocument.createRange()
  range.selectNodeContents(host)
  renderPreparedNodes(
    host,
    range.createContextualFragment(markup).childNodes,
    options,
  )
}

function bonusAt(rank, key) {
  return milestones.reduce(
    (total, milestone) =>
      milestone.rank <= rank && milestone.stat === key
        ? total + milestone.amount
        : total,
    0,
  )
}

function showRadar() {
  const host = root.querySelector('[data-radar-host]')
  if (!host) return
  const portraitDisclosure = host.closest('[data-portrait-ranks]')
  if (portraitDisclosure && !portraitDisclosure.open) return
  const current = stats.map(({ value, average }) => average ?? value)
  const series = [
    {
      id: 'current',
      label: `${copy.rank} ${currentRank}`,
      color: '#f8d575',
      data: current,
      fillArea: true,
    },
  ]
  root.querySelector('[data-preview-legend]').textContent = ''
  if (selectedRank !== currentRank) {
    const label = `${copy.rank} ${selectedRank} ${copy.selected}`
    root.querySelector('[data-preview-legend]').textContent = label
    series.push({
      id: 'preview',
      label,
      color: '#b2ec72',
      data: stats.map(
        ({ key }, index) =>
          current[index] +
          bonusAt(selectedRank, key) -
          bonusAt(currentRank, key),
      ),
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

function updateRank(rank) {
  selectedRank = rank
  const slider = root.querySelector('#lab-rank')
  if (!slider) return
  const future = rank > currentRank
  const current = rank === currentRank
  const label = current ? copy.current : future ? copy.preview : copy.achieved
  const powers = milestones
    .filter(
      ({ rank: milestone, power }) =>
        power && milestone <= rank && (!future || milestone > currentRank),
    )
    .map(({ power }) => power)
  const gains = stats.flatMap(({ key, name }) => {
    const amount = bonusAt(rank, key) - (future ? bonusAt(currentRank, key) : 0)
    return amount ? [`${name} +${amount}`] : []
  })
  const threshold = future
    ? `${formatExperience(thresholds[rank] - experience)} ${copy.remaining}`
    : `${copy.threshold} ${formatExperience(thresholds[rank])}`
  const title = `${copy.rank} ${rank} · ${label}`
  root.querySelector('[data-rank-title]').textContent =
    `${title} · ${threshold}`
  root.querySelector('[data-rank-detail]').textContent = current
    ? copy.included
    : future
      ? copy.expected
      : copy.previous
  root.querySelector('[data-rank-gains]').textContent = [
    gains.join(' · ') || copy.noBonus,
    ...powers.map((power) => `${copy.power} · ${power}`),
  ].join(' · ')
  slider.setAttribute('aria-valuetext', [title, ...gains, ...powers].join(', '))
  for (const button of root.querySelectorAll('[data-milestone]')) {
    button.setAttribute(
      'aria-pressed',
      String(Number(button.dataset.milestone) === rank),
    )
  }
  showRadar()
}

function releaseRadar() {
  disposeRadar?.()
  disposeRadar = undefined
}

function renderInner() {
  releaseRadar()
  const codexPanel = root.querySelector('#lab-chapter')
  const comparePanel = root.querySelector('[data-compare-panel]')
  if (codexPanel) {
    codexPanel.setAttribute('aria-labelledby', `lab-chapter-${chapter}`)
    mountPrototypeFixture(codexPanel, chapterMarkup(chapter, selectedRank))
  }
  if (comparePanel)
    mountPrototypeFixture(comparePanel, compareMarkup(selectedRank, storyOpen))
  const workspace = root.querySelector('[data-workspace]')
  for (const pane of [workspace, codexPanel, comparePanel]) {
    if (pane) pane.scrollTop = 0
  }
  updateRank(selectedRank)
}

function renderSheet() {
  releaseRadar()
  const panel = root.querySelector('#lab-sheet')
  panel.setAttribute('aria-labelledby', `lab-variant-${variant}`)
  mountPrototypeFixture(panel, shellMarkup(variant, selectedRank, chapter))
  const disclosure = root.querySelector('[data-portrait-ranks]')
  disclosure?.addEventListener('toggle', () => {
    if (disclosure.open) showRadar()
  })
  renderInner()
}

function closeSheet() {
  releaseRadar()
  mountPrototypeFixture(
    root.querySelector('#lab-sheet'),
    `<div class="troop-approach__closed">${buttonMarkup({
      label: copy.open,
      attributes: 'data-lab-open',
      variant: 'filled',
    })}</div>`,
  )
  root.querySelector('[data-lab-open]').focus()
}

root.addEventListener('input', (event) => {
  if (event.target.id === 'lab-rank') updateRank(Number(event.target.value))
})

root.addEventListener('click', (event) => {
  const control = event.target.closest('button')
  if (!control) return
  const {
    variant: nextVariant,
    chapter: nextChapter,
    compareMode,
    milestone,
    labOpen,
    labClose,
  } = control.dataset
  if (nextVariant && nextVariant !== variant) {
    variant = nextVariant
    url.searchParams.set('vue', variant)
    history.replaceState(null, '', url.href)
    renderSheet()
  }
  if (nextChapter && nextChapter !== chapter) {
    chapter = nextChapter
    renderInner()
  }
  if (compareMode) {
    storyOpen = compareMode === 'story'
    renderInner()
    root.querySelector('[data-compare-panel]').focus()
  }
  if (milestone !== undefined) {
    const slider = root.querySelector('#lab-rank')
    slider.value = milestone
    syncMaterialFields(root)
    updateRank(Number(milestone))
  }
  if (labClose !== undefined) closeSheet()
  if (labOpen !== undefined) {
    renderSheet()
    root.querySelector('[data-lab-close]').focus()
  }
})

mountPrototypeFixture(
  root,
  `
  ${tabsMarkup(approaches, variant, 'variant', 'lab-sheet', text('Comparer les trois approches', 'Compare the three approaches'))}
  <div id="lab-sheet" role="tabpanel"></div>`,
)
renderSheet()
