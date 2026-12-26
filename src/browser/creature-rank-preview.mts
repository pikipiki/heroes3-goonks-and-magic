import { creatureRankTabSelection } from './creature-rank-tab-selection.mjs'
import { closestTarget } from './closest-target.mjs'
import {
  comparisonMarkup,
  isRankList,
  radarModel,
} from './creature-rank-model.mjs'
import type { RankComparison } from './creature-rank-model.mjs'
import { required } from './required-value.mjs'
import {
  createUIElement,
  escapeUI,
  renderMarkup,
  useRadarChart,
} from './ui/material-components.mjs'
import { verticalTabsMarkup } from './ui/vertical-tabs.mjs'

interface RankFormatter {
  readonly format: (value: number) => string
}

interface RankPreviewOptions {
  readonly ranks: unknown
  readonly currentRank: number
  readonly language?: string
  readonly unit?: RankComparison['unit']
  readonly selection?: { rank?: number } | null
  readonly radarHost?: Element | null
}

interface RankView extends RankComparison {
  preview: RankComparison['preview']
  view: string | undefined
  readonly formatter: RankFormatter
}

const maximumRank = 10

export function rankNumberFormatter(isFrench: boolean): RankFormatter {
  const native = new Intl.NumberFormat(isFrench ? 'fr-FR' : 'en-US')

  return {
    format: (value) => native.format(value).replace(/[\u00a0\u202f]/g, ' '),
  }
}

export function rankPreviewAvailable(ranks: unknown) {
  return isRankList(ranks)
}

function captionText({ current, preview, isFrench, formatter }: RankView) {
  const { rank } = preview
  if (rank === current.rank)
    return isFrench ? 'Valeurs actuelles' : 'Current values'

  if (rank < current.rank)
    return isFrench
      ? `Rang ${rank} · déjà dépassé`
      : `Rank ${rank} · already passed`

  const threshold = formatter.format(Number(preview.threshold))

  return isFrench
    ? `Aperçu au rang ${rank} · ${threshold} XP`
    : `Preview at rank ${rank} · ${threshold} XP`
}

function controlsMarkup(
  { preview, view, isFrench }: RankView,
  integrated: boolean,
) {
  const choices = creatureRankTabSelection(view, integrated)
  const labels = {
    detail: isFrench ? 'Détail' : 'Details',
    radar: isFrench ? '5 forces' : '5 attributes',
  }
  const tabs =
    choices.length === 0
      ? ''
      : verticalTabsMarkup({
          className: 'creature-rank__tabs',
          label: isFrench ? 'Vue des gains de rang' : 'Rank gains view',
          landscapeOnly: true,
          items: choices.map(({ key, selected }) => ({
            label: labels[key],
            selected,
            attributes: `data-rank-view="${key}"`,
          })),
        })
  const sliderLabel = isFrench ? 'Rang à prévisualiser' : 'Rank to preview'

  return `<input class="creature-rank__slider" type="range" min="0" max="${maximumRank}" step="1" value="${preview.rank}" data-rank-preview data-marks="labels" aria-label="${escapeUI(sliderLabel)}"><p class="creature-rank__caption" data-rank-caption></p><div class="creature-rank__workspace${integrated ? ' creature-rank__workspace--integrated' : ''}">${tabs}<div class="creature-rank__view" data-rank-panel></div></div>`
}

function createBox(name: string) {
  const box = createUIElement('div')
  box.classList.add(name)

  return box
}

const elementIn = (parent: Element, selector: string) =>
  required(parent.querySelector(selector), `creature rank ${selector}`)

function createView({
  ranks,
  currentRank,
  language,
  unit,
  selection,
}: RankPreviewOptions): RankView | null {
  if (!isRankList(ranks)) return null

  const current = ranks[currentRank]
  if (!current) return null

  const isFrench = language === 'fr'
  const chosen = selection
    ? Number(selection.rank)
    : Math.min(currentRank + 1, ranks.length - 1)

  return {
    ranks,
    current,
    isFrench,
    formatter: rankNumberFormatter(isFrench),
    preview: ranks[chosen] ?? current,
    view: 'detail',
    unit,
  }
}

export function mountRankPreview(
  host: Element | null | undefined,
  options: RankPreviewOptions,
) {
  const shown = createView(options)
  if (!host || !shown) return () => {}

  const { selection, radarHost } = options

  let disposeRadar = () => {}

  const controls = createBox('creature-rank')
  host.append(controls)
  renderMarkup(controls, controlsMarkup(shown, Boolean(selection)))
  const detail = createBox('creature-rank__detail')
  const radar = createBox('creature-rank__radar')

  const paintDetail = () => renderMarkup(detail, comparisonMarkup(shown))

  const paintRadar = () => {
    disposeRadar = useRadarChart(radar, radarModel(shown))
  }

  function paint(view: RankView) {
    elementIn(controls, '[data-rank-caption]').textContent = captionText(view)
    const panel = elementIn(controls, '[data-rank-panel]')
    if (selection) {
      if (!panel.firstElementChild) panel.append(detail)

      if (!radar.parentElement) (radarHost ?? panel).append(radar)

      paintDetail()
      paintRadar()

      return
    }

    const active = view.view === 'radar' ? radar : detail
    if (panel.firstElementChild !== active) panel.replaceChildren(active)

    if (active === radar) paintRadar()
    else paintDetail()
  }

  controls.addEventListener('input', ({ target }) => {
    if (
      !(target instanceof HTMLInputElement) ||
      !target.matches('[data-rank-preview]')
    )
      return

    const preview = shown.ranks[Math.round(Number(target.value))]
    if (!preview || preview === shown.preview) return

    shown.preview = preview
    if (selection) selection.rank = preview.rank

    paint(shown)
  })
  controls.addEventListener('click', (event) => {
    const tab = closestTarget<HTMLElement>(event, '[data-rank-view]')
    if (!tab || tab.dataset.rankView === shown.view) return

    shown.view = tab.dataset.rankView
    paint(shown)
  })
  paint(shown)

  return () => disposeRadar()
}
