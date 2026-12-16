import {
  chipMarkup,
  createUIElement,
  escapeUI,
  renderMarkup,
  statComparisonMarkup,
  useRadarChart,
} from './ui/material-components.mjs'
import { verticalTabsMarkup } from './ui/vertical-tabs.mjs'

const maximumRank = 10
const radarMargin = { top: 24, bottom: 14, left: 36, right: 36 }
const attributeDefinitions = [
  {
    key: 'attack',
    en: ['Attack', 'ATK'],
    fr: ['Attaque', 'ATQ'],
    read: (stats) => stats.attack,
  },
  {
    key: 'defense',
    en: ['Defense', 'DEF'],
    fr: ['Défense', 'DÉF'],
    read: (stats) => stats.defense,
  },
  {
    key: 'damage',
    en: ['Damage', 'DMG'],
    fr: ['Dégâts', 'DGT'],
    read: (stats) => (stats.damageMin + stats.damageMax) / 2,
    show: (stats) => `${stats.damageMin}–${stats.damageMax}`,
  },
  {
    key: 'health',
    en: ['Health', 'HP'],
    fr: ['Points de vie', 'PV'],
    read: (stats) => stats.health,
  },
  {
    key: 'speed',
    en: ['Speed', 'SPD'],
    fr: ['Vitesse', 'VIT'],
    read: (stats) => stats.speed,
  },
]

export function rankNumberFormatter(isFrench) {
  const native = new Intl.NumberFormat(isFrench ? 'fr-FR' : 'en-US')
  return {
    format: (value) => native.format(value).replace(/[\u00a0\u202f]/g, ' '),
  }
}

const statNames = [
  'attack',
  'defense',
  'damageMin',
  'damageMax',
  'health',
  'speed',
]
const isRankStats = (stats) =>
  statNames.every((name) => Number.isFinite(stats?.[name]))

export function rankPreviewAvailable(ranks) {
  return (
    Array.isArray(ranks) &&
    ranks.length > 1 &&
    ranks.every(
      (entry, index) => entry?.rank === index && isRankStats(entry.stats),
    )
  )
}

function attributeScale(definition, ranks) {
  const values = ranks.map((entry) => definition.read(entry.stats))
  const lowest = Math.floor(Math.min(...values) * 0.8)
  const highest = Math.max(...values)
  return { lowest, highest: highest > lowest ? highest : lowest + 1 }
}

const scaled = (value, scale) =>
  Math.max(
    0,
    Math.min(
      100,
      ((value - scale.lowest) / (scale.highest - scale.lowest)) * 100,
    ),
  )

function gainChip(definition, current, preview) {
  if (definition.key === 'damage') {
    const minimum = preview.damageMin - current.damageMin
    const maximum = preview.damageMax - current.damageMax
    if (!minimum && !maximum) return null
    const rising = minimum + maximum > 0
    return {
      label: `${rising ? '▲' : '▼'} ${Math.abs(minimum)}/${Math.abs(maximum)}`,
      tone: rising ? 'success' : 'error',
    }
  }
  const difference = definition.read(preview) - definition.read(current)
  if (!difference) return null
  return {
    label: `${difference > 0 ? '▲' : '▼'} ${Math.abs(difference)}`,
    tone: difference > 0 ? 'success' : 'error',
  }
}

const plainBonus = (text) => String(text).replace(/[{}]/g, '')

function bonusChanges(currentEntry, previewEntry, isFrench) {
  const current = currentEntry.bonuses || []
  const preview = previewEntry.bonuses || []
  const gained = preview.filter((bonus) => !current.includes(bonus))
  const lost = current.filter((bonus) => !preview.includes(bonus))
  if (!gained.length && !lost.length) return ''
  const chips = [
    ...gained.map((bonus) =>
      chipMarkup({ label: '▲ ' + plainBonus(bonus), tone: 'success' }),
    ),
    ...lost.map((bonus) =>
      chipMarkup({ label: '▼ ' + plainBonus(bonus), tone: 'error' }),
    ),
  ].join('')
  const label = isFrench ? 'Capacités modifiées' : 'Changed abilities'
  return `<p class="creature-rank__bonuses" aria-label="${escapeUI(label)}">${chips}</p>`
}

const shownStat = (unit, name, current, preview) =>
  Number.isFinite(unit?.[name])
    ? unit[name] + preview[name] - current[name]
    : preview[name]

function shownStats(unit, current, preview) {
  return Object.fromEntries(
    statNames.map((name) => [name, shownStat(unit, name, current, preview)]),
  )
}

function comparisonMarkup({ ranks, currentRank, previewRank, isFrench, unit }) {
  const current = ranks[currentRank].stats
  const preview = ranks[previewRank].stats
  const shownCurrent = shownStats(unit, current, current)
  const shownPreview = shownStats(unit, current, preview)
  const rows = attributeDefinitions.map((definition) => {
    const [name, short] = isFrench ? definition.fr : definition.en
    const scale = attributeScale(definition, ranks)
    const before = scaled(definition.read(current), scale)
    const after = scaled(definition.read(preview), scale)
    const show = definition.show || definition.read
    return {
      name,
      short,
      value: show(shownPreview),
      gain:
        previewRank === currentRank
          ? null
          : gainChip(definition, current, preview),
      progress: {
        value: Math.min(before, after),
        buffer: Math.max(before, after),
        label: `${name} · ${show(shownCurrent)} → ${show(shownPreview)}`,
      },
    }
  })
  const table = statComparisonMarkup({
    rows,
    label: isFrench ? 'Caractéristiques du rang' : 'Rank attributes',
  })
  return table + bonusChanges(ranks[currentRank], ranks[previewRank], isFrench)
}

function radarModel({ ranks, currentRank, previewRank, isFrench }) {
  const scales = attributeDefinitions.map((definition) =>
    attributeScale(definition, ranks),
  )
  const seriesFor = (rank, color, extra) => ({
    id: `rank-${rank}`,
    label: (isFrench ? 'Rang ' : 'Rank ') + rank,
    color,
    data: attributeDefinitions.map((definition, index) =>
      scaled(definition.read(ranks[rank].stats), scales[index]),
    ),
    valueFormatter: (value, { dataIndex }) => {
      const definition = attributeDefinitions[dataIndex]
      return String((definition.show || definition.read)(ranks[rank].stats))
    },
    ...extra,
  })
  const series = [
    seriesFor(currentRank, '#edca84', { fillArea: true, hideMark: true }),
  ]
  if (previewRank !== currentRank) {
    series.push(
      seriesFor(
        previewRank,
        previewRank > currentRank ? '#b5f07a' : '#ffb4ab',
        { hideMark: false },
      ),
    )
  }
  return {
    metrics: attributeDefinitions.map((definition) => ({
      name: (isFrench ? definition.fr : definition.en)[1],
      min: 0,
      max: 100,
    })),
    series,
    margin: radarMargin,
    label: isFrench
      ? `Radar des 5 forces : rang ${currentRank} comparé au rang ${previewRank}`
      : `Five attributes radar: rank ${currentRank} compared with rank ${previewRank}`,
  }
}

function captionText({ ranks, currentRank, previewRank, isFrench, formatter }) {
  if (previewRank === currentRank)
    return isFrench ? 'Valeurs actuelles' : 'Current values'
  if (previewRank < currentRank)
    return isFrench
      ? `Rang ${previewRank} · déjà dépassé`
      : `Rank ${previewRank} · already passed`
  const threshold = formatter.format(ranks[previewRank].threshold)
  return isFrench
    ? `Aperçu au rang ${previewRank} · ${threshold} XP`
    : `Preview at rank ${previewRank} · ${threshold} XP`
}

function controlsMarkup({ previewRank, view, isFrench, integrated }) {
  const tabs = integrated
    ? ''
    : verticalTabsMarkup({
        className: 'creature-rank__tabs',
        label: isFrench ? 'Vue des gains de rang' : 'Rank gains view',
        landscapeOnly: true,
        items: [
          { key: 'detail', label: isFrench ? 'Détail' : 'Details' },
          { key: 'radar', label: isFrench ? '5 forces' : '5 attributes' },
        ].map(({ key, label }) => ({
          label,
          selected: key === view,
          attributes: `data-rank-view="${key}"`,
        })),
      })
  const sliderLabel = isFrench ? 'Rang à prévisualiser' : 'Rank to preview'
  return `<input class="creature-rank__slider" type="range" min="0" max="${maximumRank}" step="1" value="${previewRank}" data-rank-preview data-marks="labels" aria-label="${escapeUI(sliderLabel)}"><p class="creature-rank__caption" data-rank-caption></p><div class="creature-rank__workspace${integrated ? ' creature-rank__workspace--integrated' : ''}">${tabs}<div class="creature-rank__view" data-rank-panel></div></div>`
}

export function mountRankPreview(
  host,
  { ranks, currentRank, language, unit, selection, radarHost },
) {
  if (!host || !rankPreviewAvailable(ranks) || !ranks[currentRank])
    return () => {}
  const isFrench = language === 'fr'
  const options = {
    ranks,
    currentRank,
    isFrench,
    formatter: rankNumberFormatter(isFrench),
    previewRank: selection
      ? ranks[selection.rank]
        ? selection.rank
        : currentRank
      : Math.min(currentRank + 1, ranks.length - 1),
    view: 'detail',
    unit,
  }
  let disposeRadar = () => {}
  const controls = createUIElement('div')
  controls.classList.add('creature-rank')
  host.append(controls)
  renderMarkup(
    controls,
    controlsMarkup({ ...options, integrated: Boolean(selection) }),
  )
  const detail = createUIElement('div')
  detail.classList.add('creature-rank__detail')
  const radar = createUIElement('div')
  radar.classList.add('creature-rank__radar')
  const paint = () => {
    controls.querySelector('[data-rank-caption]').textContent =
      captionText(options)
    const active = options.view === 'radar' ? radar : detail
    const panel = controls.querySelector('[data-rank-panel]')
    if (selection) {
      if (!panel.firstElementChild) panel.append(detail)
      if (!radar.parentElement) (radarHost ?? panel).append(radar)
      renderMarkup(detail, comparisonMarkup(options))
      disposeRadar = useRadarChart(radar, radarModel(options))
      return
    }
    if (panel.firstElementChild !== active) panel.replaceChildren(active)
    if (active === radar)
      disposeRadar = useRadarChart(radar, radarModel(options))
    else renderMarkup(detail, comparisonMarkup(options))
  }
  controls.addEventListener('input', (event) => {
    if (!event.target.matches('[data-rank-preview]')) return
    const rank = Math.round(Number(event.target.value))
    if (rank === options.previewRank || !ranks[rank]) return
    options.previewRank = rank
    if (selection) selection.rank = rank
    paint()
  })
  controls.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-rank-view]')
    if (!tab || tab.dataset.rankView === options.view) return
    options.view = tab.dataset.rankView
    paint()
  })
  paint()
  return () => disposeRadar()
}
