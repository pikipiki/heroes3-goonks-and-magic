import { creaturePortrait } from './creature-portraits.mjs'
import { gameDate } from './game-calendar.mjs'
import { getLanguage } from './locale-state.mjs'
import { escapeUI, renderMarkup } from './ui/material-components.mjs'

interface RecruitForm {
  readonly id?: number
  readonly key?: string
  readonly name?: string
  readonly built?: boolean
}

interface RecruitRow {
  readonly forms?: readonly RecruitForm[]
  readonly count?: number
  readonly growth?: number | null
  readonly summoned?: boolean
}

interface RecruitTown {
  readonly id: number
  readonly name?: string
  readonly weeklyRecruits?: readonly RecruitRow[]
}

export interface WeeklyRecruitsState {
  readonly weeklyRecruitsReady?: boolean
  readonly day?: number
  readonly armyTownId?: number
  readonly monsterWeekDetails?: string
  readonly towns?: readonly RecruitTown[]
}

const french = {
  loading: 'Chargement des recrues…',
  empty: 'Aucune ville sous ton contrôle.',
  locked: 'Verrouillée',
  portal: 'Portail d’invocation',
  town: 'Ville',
  table: 'Recrues par niveau',
  creatures: 'Créatures',
  stock: 'En stock',
  next: 'Semaine suivante',
  lockedNote:
    '🔒 Forme verrouillée. Stock partagé entre les formes débloquées d’une même ligne.',
  estimate:
    'Prévision selon les bâtiments actuels et les bonus connus. Les semaines spéciales peuvent la modifier.',
}

type RecruitText = typeof french

const english: RecruitText = {
  loading: 'Loading recruits…',
  empty: 'No towns under your control.',
  locked: 'Locked',
  portal: 'Summoning portal',
  town: 'Town',
  table: 'Recruits by level',
  creatures: 'Creatures',
  stock: 'In stock',
  next: 'Next week',
  lockedNote:
    '🔒 Locked tier. Stock shared across unlocked tiers of the same line.',
  estimate:
    'Estimate based on current buildings and known bonuses. Special weeks may alter this.',
}

const weekMarkup = ({ monsterWeekDetails }: WeeklyRecruitsState) =>
  monsterWeekDetails
    ? `<p class="weekly-note">${escapeUI(monsterWeekDetails)}</p>`
    : ''

function formMarkup(unit: RecruitForm, text: RecruitText) {
  const lock = unit.built
    ? ''
    : ` <span role="img" aria-label="${text.locked}">🔒</span>`

  return `<li class="${unit.built ? '' : 'weekly-locked'}"><span>${escapeUI(unit.name)}</span>${lock}</li>`
}

function rowMarkup(row: RecruitRow, text: RecruitText) {
  const forms = row.forms || []
  const [first] = forms
  if (!first) return ''

  const names = forms.map((unit) => formMarkup(unit, text)).join('')
  const portal = row.summoned
    ? `<li class="weekly-locked">${text.portal}</li>`
    : ''
  const growth = Number.isInteger(row.growth) ? `+${row.growth}` : '—'

  return `<tr><th scope="row"><div class="weekly-creatures">${creaturePortrait(first)}<ul>${names}${portal}</ul></div></th><td>${row.count}</td><td class="weekly-incoming">${growth}</td></tr>`
}

function townControlMarkup(
  town: RecruitTown,
  towns: readonly RecruitTown[],
  text: RecruitText,
) {
  if (towns.length <= 1) return `<h3>${escapeUI(town.name)}</h3>`

  const options = towns.map(
    (item) =>
      `<option value="${item.id}" ${item.id === town.id ? 'selected' : ''}>${escapeUI(item.name)}</option>`,
  )

  return `<label class="weekly-town">${text.town} <select>${options.join('')}</select></label>`
}

function rosterMarkup(
  town: RecruitTown,
  towns: readonly RecruitTown[],
  state: WeeklyRecruitsState,
  text: RecruitText,
) {
  const control = townControlMarkup(town, towns, text)
  const rows = (town.weeklyRecruits || []).map((row) => rowMarkup(row, text))
  const days = gameDate(state.day)?.untilNextWeek || 0

  return `<section class="weekly-roster ui-context-layout" data-ui-close-only><aside data-ui-rail-context data-ui-header-calendar data-days="${days}" data-compact-title>${control}</aside><div data-ui-main-panel>
   ${weekMarkup(state)}<table aria-label="${text.table}"><thead><tr><th scope="col">${text.creatures}</th><th scope="col">${text.stock}</th><th scope="col">${text.next}</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
   <div data-ui-rail-notes><p class="weekly-note">${text.lockedNote}</p>
   <p class="weekly-note">${text.estimate}</p></div></section>`
}

const signatureOf = (
  state: WeeklyRecruitsState,
  towns: readonly RecruitTown[],
  town: RecruitTown | undefined,
) =>
  JSON.stringify([
    state.weeklyRecruitsReady,
    gameDate(state.day),
    getLanguage(),
    towns.map((item) => [item.id, item.name]),
    town?.weeklyRecruits,
    weekMarkup(state),
  ])

export function createWeeklyRecruits(body: Element) {
  let townId: number | undefined
  let signature: string | undefined

  function showTown(
    town: RecruitTown,
    towns: readonly RecruitTown[],
    state: WeeklyRecruitsState,
  ) {
    const active = document.activeElement
    const focused = body.contains(active) && active?.matches('select')
    const scroll = body.scrollTop
    const text = getLanguage() === 'fr' ? french : english
    renderMarkup(body, rosterMarkup(town, towns, state, text))
    const selector = body.querySelector('select')
    selector?.addEventListener('change', () => {
      townId = Number(selector.value)
      update(state)
    })
    if (focused) selector?.focus({ preventScroll: true })

    body.scrollTop = scroll
  }

  function update(state: WeeklyRecruitsState) {
    const towns = state.towns || []
    const town = towns.find((item) => item.id === townId) || towns[0]
    townId = town?.id
    const next = signatureOf(state, towns, town)
    if (signature === next) return

    signature = next
    const text = getLanguage() === 'fr' ? french : english
    if (!state.weeklyRecruitsReady)
      renderMarkup(body, `<p role="status">${text.loading}</p>`)
    else if (town) showTown(town, towns, state)
    else renderMarkup(body, `${weekMarkup(state)}<p>${text.empty}</p>`)
  }

  return {
    open(state: WeeklyRecruitsState) {
      townId = state.armyTownId
      signature = undefined
      update(state)
    },
    update,
  }
}
