import { closestTarget } from './closest-target.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import {
  gameMarkup,
  guildMarkup,
  guildViews,
  kingdomName,
  primarySkillNames,
  profileMarkup,
  rowName,
  sectionMarkup,
  translator,
} from './thieves-guild-markup.mjs'
import {
  createMaterialSelects,
  renderMarkup,
  useRadarChart,
  useScreenComponents,
} from './ui/material-components.mjs'
const enoughRankings = 3
const seriesColors = ['#f8d575', '#82d7ef']
const partOf = (panel, selector) =>
  required(panel.querySelector(selector), selector)
function comparedPlayers({ color, comparison, data }) {
  const players = data.players || []
  const inspected = players.find((player) => player.color === color)
  const other = players.find(
    (player) => player.color === comparison && player.color !== color,
  )
  return [inspected, other].flatMap((player) => (player ? [player] : []))
}
const countPlayers = ({ players }) => players?.length ?? 0
function knownRows({ data }, selected) {
  const last = countPlayers(data)
  return (data.rows || []).filter(
    ({ ranks }) =>
      selected.length > 0 &&
      selected.every(({ color }) => {
        const rank = ranks?.[color]
        return (
          rank !== undefined &&
          Number.isInteger(rank) &&
          rank >= 1 &&
          rank <= last
        )
      }),
  )
}
function radarModel(screen, rows, selected) {
  const text = translator(screen)
  const last = countPlayers(screen.data)
  const mirrored = (rank) => last + 1 - rank
  return {
    metrics: rows.map((row) => ({
      name: rowName(screen, row),
      max: last,
      min: 0,
    })),
    series: selected.map((player, index) => ({
      id: `kingdom-${player.color}`,
      label: kingdomName(screen, player),
      color: seriesColors[index],
      data: rows.map(({ ranks }) => mirrored(Number(ranks?.[player.color]))),
      fillArea: index === 0,
      hideMark: false,
      valueFormatter: (value) =>
        text(`Rank ${mirrored(value)}`, `Rang ${mirrored(value)}`),
    })),
    label: text(
      'Kingdom rankings radar. Exact ranks are available in the table tab.',
      'Radar des classements des royaumes. Les rangs exacts sont disponibles dans l’onglet tableau.',
    ),
  }
}
function drawRadarFacts(panel, screen, rows, selected) {
  const text = translator(screen)
  const summary = partOf(panel, '.guild-radar-summary')
  const enough = rows.length >= enoughRankings
  partOf(panel, '.guild-radar-status').textContent = enough
    ? text(
        `${rows.length} known rankings. Unknown rankings are omitted.`,
        `${rows.length} classements connus. Les classements inconnus sont omis.`,
      )
    : text(
        'Not enough shared intelligence: at least 3 known rankings are needed.',
        'Renseignements communs insuffisants : au moins 3 classements connus sont nécessaires.',
      )
  const names = selected.map((player) =>
    gameMarkup(kingdomName(screen, player)),
  )
  renderMarkup(
    partOf(panel, '.guild-radar-legend'),
    names
      .map((name, index) => `<span data-guild-series="${index}">${name}</span>`)
      .join(' / '),
  )
  summary.classList.toggle('guild-radar-known-facts', !enough)
  const facts = (enough ? rows : screen.data.rows || []).map((row) => {
    const ranks = selected.map(
      ({ color }, index) => `${names[index]} ${row.ranks?.[color] ?? '?'} `,
    )
    return `<li>${gameMarkup(rowName(screen, row))}: ${ranks.join(' ; ')}</li>`
  })
  renderMarkup(summary, `<ul>${facts.join('')}</ul>`)
  return summary
}
function createRadar(panel) {
  let dispose = null
  function release() {
    dispose?.()
    dispose = null
    panel.querySelector('[data-guild-radar]')?.remove()
  }
  function show(screen) {
    release()
    const selected = comparedPlayers(screen)
    const rows = knownRows(screen, selected)
    const summary = drawRadarFacts(panel, screen, rows, selected)
    if (rows.length < enoughRankings) return
    const host = document.createElement('div')
    host.className = 'guild-radar-chart'
    host.dataset['guildRadar'] = ''
    host.setAttribute('aria-describedby', summary.id)
    summary.before(host)
    dispose = useRadarChart(host, radarModel(screen, rows, selected))
  }
  return { release, show }
}
function showProfile(panel, screen) {
  const players = screen.data.players || []
  const player =
    players.find(({ color }) => color === screen.color) || players[0]
  const container = partOf(panel, '.guild-profile')
  if (!player) {
    const nothing = translator(screen)(
      'No intelligence available.',
      'Aucun renseignement disponible.',
    )
    renderMarkup(container, `<p>${nothing}</p>`)
    return
  }
  renderMarkup(container, profileMarkup(screen, player))
  const terms = container.querySelectorAll('.ui-stat-grid dt')
  for (const [index, name] of primarySkillNames(screen).entries()) {
    const term = required(terms[index], 'characteristic')
    term.title = name
    term.setAttribute('aria-label', name)
  }
}
function markView(panel, view) {
  for (const button of panel.querySelectorAll('[data-guild-view]'))
    button.setAttribute(
      'aria-pressed',
      String(button.dataset['guildView'] === view),
    )
}
function readScreen(previous, data) {
  const players = data.players || []
  const listed = (color) => players.some((player) => player.color === color)
  const color = listed(previous.color)
    ? previous.color
    : (players[0]?.color ?? null)
  const comparison =
    listed(previous.comparison) && previous.comparison !== color
      ? previous.comparison
      : null
  const { view } = previous
  return { data, language: getLanguage(), view, color, comparison }
}
export function createThievesGuildView(panel) {
  let screen = {
    data: {},
    language: 'en',
    view: 'rankings',
    color: null,
    comparison: null,
  }
  let selects
  const radar = createRadar(panel)
  function showView() {
    markView(panel, screen.view)
    radar.release()
    renderMarkup(partOf(panel, '.guild-workspace'), sectionMarkup(screen))
    if (screen.view === 'intelligence') showProfile(panel, screen)
    if (screen.view === 'radar') radar.show(screen)
    selects ??= createMaterialSelects(panel)
    selects.update()
    useScreenComponents(panel)
  }
  function inspect(color) {
    const repeated = screen.comparison === color
    screen = {
      ...screen,
      color,
      comparison: repeated ? null : screen.comparison,
    }
    const compare = panel.querySelector('[data-guild-compare]')
    if (repeated && compare) compare.value = ''
    for (const field of panel.querySelectorAll('[data-guild-player]'))
      field.value = String(color)
    selects?.update()
    if (screen.view === 'radar') radar.show(screen)
    else showProfile(panel, screen)
  }
  panel.addEventListener('click', (event) => {
    const tab = closestTarget(event, '.guild-view-tabs [data-guild-view]')
    if (!tab || panel.dataset['kind'] !== 'thieves-guild') return
    const view = guildViews.find((name) => name === tab.dataset['guildView'])
    screen = { ...screen, view: required(view, 'guild view') }
    showView()
  })
  panel.addEventListener('change', (event) => {
    const compare = closestTarget(event, '[data-guild-compare]')
    if (compare) {
      const comparison = compare.value === '' ? null : Number(compare.value)
      screen = { ...screen, comparison }
      radar.show(screen)
      return
    }
    const field = closestTarget(event, '[data-guild-player]')
    if (field) inspect(Number(field.value))
  })
  return {
    deactivate() {
      radar.release()
      selects = undefined
    },
    update(next) {
      radar.release()
      screen = readScreen(screen, next || {})
      panel.dataset['players'] = String(countPlayers(screen.data))
      panel.dataset['guildLayout'] = 'responsive'
      renderMarkup(panel, guildMarkup(screen))
      showView()
    },
  }
}
