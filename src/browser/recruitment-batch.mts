import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { startWait } from './timed-wait.mjs'
import {
  buttonMarkup,
  createUIElement,
  escapeUI,
  renderMarkup,
  useActionDock,
} from './ui/material-components.mjs'

interface RecruitUnit {
  readonly id?: number | undefined
  readonly key?: string | undefined
  readonly name?: string | null | undefined
  readonly icon?: string | undefined
}

interface RecruitVariant extends RecruitUnit {
  readonly built?: boolean
}

interface RecruitFamily {
  readonly level: number
  readonly count: number
  readonly variants: readonly RecruitVariant[]
}

interface FortState {
  readonly mode?: string
  readonly turn?: boolean
  readonly fortFamilies?: readonly RecruitFamily[]
}

interface RecruitRow {
  readonly level: number
  readonly count: number
  readonly unit: RecruitUnit
  readonly recruited?: number
}

interface PendingBatch {
  readonly rows: readonly RecruitRow[]
  signature?: string
}

interface BatchOptions {
  readonly root: HTMLElement
  readonly body: HTMLElement
  readonly getState: () => FortState
  readonly openSheet: (name: string, title: string) => void
  readonly command: (action: number) => void
  readonly portrait: (unit: RecruitUnit) => string
}

const recruitAllAction = 53
const answerLimit = 2200
const settleDelay = 350
const leavingModes = new Set<unknown>(['menu', 'lobby', 'load'])

const translated = (english: string, french: string) =>
  getLanguage() === 'fr' ? french : english

function createTimer(duration: number, action: () => void) {
  let cancel: (() => void) | undefined
  return {
    get running() {
      return cancel !== undefined
    },
    start() {
      const wait = startWait(duration)
      cancel = wait.cancel
      void wait.finished.then(action)
    },
    stop() {
      cancel?.()
      cancel = undefined
    },
  }
}

function recruitRows({ fortFamilies }: FortState) {
  const rows: RecruitRow[] = []
  for (const { level, count, variants } of fortFamilies || []) {
    const best = variants.filter((unit) => unit.built).at(-1)
    if (!best) continue
    const { id: unitId, key, name, icon } = best
    rows.push({ level, count, unit: { id: unitId, key, name, icon } })
  }
  return rows
}

const stockOf = ({ fortFamilies }: FortState, { level }: RecruitRow) =>
  fortFamilies?.find((family) => family.level === level)?.count

function factsText({ count, recruited }: RecruitRow) {
  const available = `${count} ${translated('available', count === 1 ? 'disponible' : 'disponibles')}`
  if (recruited === undefined) return available
  const word = recruited === 1 ? 'recrutée' : 'recrutées'
  return `${recruited} ${translated('recruited', word)} · ${available}`
}

const confirmationNote = () =>
  `<p class="recruit-batch-note">${translated(
    'Recruit the highest available evolutions you can afford? They join the garrison. Available army slots and resource costs still apply.',
    'Recruter les meilleures évolutions disponibles que tes ressources permettent ? Elles rejoindront la garnison, dans la limite des emplacements libres.',
  )}</p>`

const resultNote = () =>
  `<p class="recruit-batch-note" role="status">${translated(
    'Review the recruited creatures and remaining stock above.',
    'Consulte les créatures recrutées et le stock restant ci-dessus.',
  )}</p>`

const confirmationActions = () =>
  buttonMarkup({
    label: translated('Recruit all', 'Tout recruter'),
    attributes: 'data-ui="confirm-recruit-all"',
    variant: 'filled',
  }) +
  buttonMarkup({
    label: translated('Cancel', 'Annuler'),
    attributes: 'data-ui="close-sheet"',
  })

const resultActions = () =>
  buttonMarkup({
    label: translated('Back', 'Retour'),
    attributes: 'data-ui="close-sheet"',
    variant: 'filled',
  })

function createBatchView({
  body,
  portrait,
}: Pick<BatchOptions, 'body' | 'portrait'>) {
  let actionDock: HTMLElement | null = null

  const rowMarkup = (row: RecruitRow) =>
    `<article>${portrait(row.unit)}<div class="recruit-batch-facts"><h3>${escapeUI(row.unit.name)}</h3><p>${factsText(row)}</p></div></article>`

  function clearActions() {
    actionDock?.remove()
    actionDock = null
  }

  function show(rows: readonly RecruitRow[], note: string, actions: string) {
    renderMarkup(
      body,
      `<section class="recruit-batch-content"><div class="recruit-all-roster">${rows.map(rowMarkup).join('')}</div>${note}</section>`,
    )
    actionDock = createUIElement('footer')
    actionDock.classList.add('recruit-batch-actions')
    renderMarkup(actionDock, actions)
    const sheet = required(body.closest('.mobile-sheet'), 'recruitment sheet')
    sheet.insertBefore(actionDock, sheet.querySelector(':scope>footer'))
    useActionDock(actionDock, { overflow: false })
  }

  function showBusy() {
    const button = actionDock?.querySelector<HTMLButtonElement>(
      '[data-ui=confirm-recruit-all]',
    )
    if (!button) return
    button.disabled = true
    button.setAttribute('aria-busy', 'true')
    button.textContent = translated('Recruiting…', 'Recrutement…')
  }

  return { clearActions, show, showBusy }
}

export function createRecruitmentBatch({
  root,
  body,
  getState,
  openSheet,
  command,
  portrait,
}: BatchOptions) {
  const view = createBatchView({ body, portrait })
  const answer = createTimer(answerLimit, finish)
  const settle = createTimer(settleDelay, finish)
  let pending: PendingBatch | null = null

  function finish() {
    answer.stop()
    const current = getState()
    if (!pending || current.mode !== 'fort') return
    const { rows } = pending
    pending = null
    settle.stop()
    if (root.dataset.sheet !== 'recruit-all') return
    const results = rows.map((row) => {
      const count = stockOf(current, row) ?? row.count
      return { ...row, count, recruited: Math.max(0, row.count - count) }
    })
    view.clearActions()
    openSheet(
      'recruitment-summary',
      translated('Recruited creatures', 'Créatures recrutées'),
    )
    view.show(results, resultNote(), resultActions())
  }

  root.addEventListener('goonk-recruit-all', () => {
    const state = getState()
    if (!state.turn || pending) return
    view.clearActions()
    openSheet(
      'recruit-all',
      translated('Recruit all creatures', 'Recruter toutes les créatures'),
    )
    view.show(recruitRows(state), confirmationNote(), confirmationActions())
  })

  return {
    close: view.clearActions,
    confirm() {
      const state = getState()
      if (!state.turn || pending || root.dataset.sheet !== 'recruit-all') return
      pending = { rows: recruitRows(state) }
      view.showBusy()
      answer.start()
      command(recruitAllAction)
    },
    update(state: FortState) {
      if (!pending) return
      if (leavingModes.has(state.mode)) {
        pending = null
        answer.stop()
        settle.stop()
        return
      }
      if (state.mode !== 'fort') return
      if (!answer.running) answer.start()
      const signature = JSON.stringify(
        (state.fortFamilies || []).map(({ level, count }) => [level, count]),
      )
      if (signature === pending.signature) return
      pending.signature = signature
      settle.stop()
      if (pending.rows.some((row) => stockOf(state, row) !== row.count))
        settle.start()
    },
  }
}
