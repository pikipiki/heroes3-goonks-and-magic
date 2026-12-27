import { isRankList, radarModel, rankDetails } from './creature-rank-model.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { required } from './required-value.mjs'
import { createUIElement, useRadarChart } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  readMessage,
  showCreatureRankDetails,
  showCreatureRankPreview,
} from './ui/mui-runtime.mjs'

import type { CreatureRankView } from '../components/creature/CreatureRankViewTabs/CreatureRankViewTabs.types.js'
import type { CreatureRankControls } from '../containers/creature/CreatureRankPreviewContainer/CreatureRankPreviewContainer.types.js'
import type {
  RankFormatter,
  RankPanels,
  RankPreviewOptions,
  RankView,
} from './creature-rank-preview.types.mjs'

const MAXIMUM_RANK = 10

export function rankNumberFormatter(isFrench: boolean): RankFormatter {
  const native = new Intl.NumberFormat(isFrench ? 'fr-FR' : 'en-US')

  function format(value: number): string {
    return native.format(value).replace(/[\u00a0\u202f]/g, ' ')
  }

  return { format }
}

export function rankPreviewAvailable(ranks: unknown): boolean {
  return isRankList(ranks)
}

function captionText({
  current,
  preview,
  isFrench,
  formatter,
}: RankView): string {
  const language = isFrench ? 'fr' : 'en'
  const { rank } = preview

  if (rank === current.rank) {
    return readMessage('creatureRank.current', language)
  }

  if (rank < current.rank) {
    return readMessage('creatureRank.passed', language).replace(
      '{rank}',
      String(rank),
    )
  }

  const threshold = formatter.format(Number(preview.threshold))

  return readMessage('creatureRank.preview', language)
    .replace('{rank}', String(rank))
    .replace('{experience}', threshold)
}

function createBox(name: string): HTMLDivElement {
  const box = createUIElement('div')
  box.classList.add(name)

  return box
}

function createView({
  ranks,
  currentRank,
  language,
  unit,
  selection,
}: RankPreviewOptions): RankView | null {
  if (!isRankList(ranks)) {
    return null
  }

  const current = ranks[currentRank]
  if (!current) {
    return null
  }

  const isFrench = language === 'fr'
  const chosen = selection
    ? Number(selection.rank)
    : Math.min(currentRank + 1, ranks.length - 1)

  const formatter = rankNumberFormatter(isFrench)
  const preview = ranks[chosen] ?? current

  return {
    ranks,
    current,
    isFrench,
    formatter,
    preview,
    view: 'detail',
    unit,
  }
}

function readControls(shown: RankView): CreatureRankControls {
  const caption = captionText(shown)
  const {
    preview: { rank },
    view: selectedView,
  } = shown

  return { caption, rank, selectedView }
}

function createRankPanels(
  shown: RankView,
  integrated: boolean,
  radarHost: Element | null | undefined,
): RankPanels {
  const detail = createBox('creature-rank__detail')
  const radar = createBox('creature-rank__radar')
  let panel: HTMLDivElement | null = null
  let releaseRadar: () => void

  function attachView(element: HTMLDivElement | null): void {
    panel = element
  }

  function paintDetail(): void {
    showCreatureRankDetails(detail, rankDetails(shown))
  }

  function paint(): void {
    const activePanel = required(panel, 'creature rank panel')

    if (integrated) {
      if (!detail.parentElement) {
        activePanel.append(detail)
      }

      if (!radar.parentElement) {
        const chart = radarHost ?? activePanel
        chart.append(radar)
      }

      paintDetail()
      releaseRadar = useRadarChart(radar, radarModel(shown))

      return
    }

    const active = shown.view === 'radar' ? radar : detail

    if (activePanel.firstElementChild !== active) {
      activePanel.replaceChildren(active)
    }

    if (active === radar) {
      releaseRadar = useRadarChart(radar, radarModel(shown))
    } else {
      paintDetail()
    }
  }

  function release(): void {
    releaseRadar?.()
    disposeMaterialRoot(detail, false)
    radar.remove()
  }

  return { attachView, paint, release }
}

function bindRankPreview(
  host: Element,
  shown: RankView,
  options: RankPreviewOptions,
): () => void {
  const { selection, radarHost } = options
  const source = createStateStore(readControls(shown))
  const language = shown.isFrench ? 'fr' : 'en'
  const controls = createBox('creature-rank')
  const integrated = selection != null
  const panels = createRankPanels(shown, integrated, radarHost)

  function selectRank(rank: number): void {
    const preview = shown.ranks[rank]

    if (!preview || preview === shown.preview) {
      return
    }

    shown.preview = preview

    if (selection) {
      selection.rank = preview.rank
    }

    source.publish(readControls(shown))
    panels.paint()
  }

  function selectView(view: CreatureRankView): void {
    shown.view = view
    source.publish(readControls(shown))
    panels.paint()
  }

  function release(): void {
    panels.release()
    disposeMaterialRoot(controls, false)
    controls.remove()
  }

  const sliderLabel = readMessage('creatureRank.slider', language)
  const tabsLabel = readMessage('creatureRank.views', language)
  const detailLabel = readMessage('creatureRank.detail', language)
  const radarLabel = readMessage('creatureRank.attributes', language)

  host.append(controls)
  showCreatureRankPreview(controls, {
    source,
    integrated,
    maximumRank: MAXIMUM_RANK,
    sliderLabel,
    tabsLabel,
    detailLabel,
    radarLabel,
    attachView: panels.attachView,
    onRankChange: selectRank,
    onSelect: selectView,
  })
  panels.paint()

  return release
}

export function mountRankPreview(
  host: Element | null | undefined,
  options: RankPreviewOptions,
): () => void {
  const shown = createView(options)

  if (!host || !shown) {
    return () => {}
  }

  return bindRankPreview(host, shown, options)
}
