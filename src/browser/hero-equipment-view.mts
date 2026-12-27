import { artifactBonusView } from './advanced-classes-details.mjs'
import { heroIconAtlas } from './engine/engine-pictures.mjs'
import { paintCreaturePortraits } from './creature-portraits.mjs'
import { paintArtifactIcons } from './artifact-icons.mjs'
import { createArmyView, focusPart, partOf } from './hero-army-view.mjs'
import {
  heroArmyOf,
  heroOf,
  isFrench,
  listedArtifacts,
  selectedTroop,
} from './hero-sheet-data.mjs'
import { heroNativeSheetSource } from './hero-sheet-header-source.mjs'
import { heroCampaignEffectsView } from './hero-skills-markup.mjs'
import { heroVitalsView } from './hero-sheet-markup.mjs'
import { required } from './required-value.mjs'
import { renderPreparedNodes } from './ui/material-components.mjs'
import {
  showCommanderDockArt,
  showHeroArtifactSetBonuses,
  showHeroCampaignEffects,
  showHeroSheetVitals,
} from './ui/mui-runtime.mjs'
import { clearRenderedNodes } from './ui/render.mjs'

import type { ArmyView } from './hero-army-view.mjs'
import type { TroopPortraitSource } from './hero-army-view.types.mjs'
import type { HeroSession, PortraitArea } from './hero-sheet-data.mjs'
import type { HeroPortrait } from './hero-sheet-markup.mjs'
import type { PanelMount } from './ui/material-components.mjs'
import type { HeroArmyDockActions } from '../components/hero/HeroArmyDock/HeroArmyDock.types'

interface ViewOptions {
  readonly panel: HTMLElement
  readonly mount: PanelMount
  readonly session: HeroSession
  readonly portrait: HeroPortrait
  readonly portraitSource: TroopPortraitSource
  readonly dockActions: HeroArmyDockActions
  readonly onUpgradeAll: () => void
}

const gameWidth = 800
const gameHeight = 600
const faceWidth = 58
const faceHeight = 64
const COMMANDER_FALLBACK = './web/h3-theme/commander/defense.svg'
const drawnIcons = new WeakMap<Element, HTMLCanvasElement>()

const contextOf = (canvas: HTMLCanvasElement) =>
  required(canvas.getContext('2d'), 'hero drawing context')

function paintFace(
  face: HTMLCanvasElement,
  source: HTMLCanvasElement,
  { h: height, w: width, x: left, y: top }: PortraitArea,
) {
  contextOf(face).drawImage(
    source,
    (left * source.width) / gameWidth,
    (top * source.height) / gameHeight,
    (width * source.width) / gameWidth,
    (height * source.height) / gameHeight,
    0,
    0,
    faceWidth,
    faceHeight,
  )
}

function paintHeroIcons(panel: Element, atlas: HTMLCanvasElement) {
  for (const canvas of panel.querySelectorAll<HTMLCanvasElement>(
    '[data-hero-icon]',
  )) {
    if (drawnIcons.get(canvas) === atlas) continue

    const index = Number(canvas.dataset['heroIcon'])
    const { width: size } = canvas
    const columns = atlas.width / size
    const context = contextOf(canvas)
    context.clearRect(0, 0, size, size)
    context.drawImage(
      atlas,
      (index % columns) * size,
      Math.floor(index / columns) * size,
      size,
      size,
      0,
      0,
      size,
      size,
    )
    drawnIcons.set(canvas, atlas)
  }
}

function readFocus(panel: Element) {
  const focused = document.activeElement
  const data = focused instanceof HTMLElement ? focused.dataset : {}

  return {
    rebalance: panel.querySelector('[data-hero-source-rebalance]') === focused,
    machine: data['warMachine'],
    discard: data['warMachineActive'] === '2',
    armySlot:
      focused?.closest<HTMLElement>('[data-army-slot]')?.dataset['armySlot'],
  }
}

type SheetFocus = ReturnType<typeof readFocus>

function focusArmySlot(panel: Element, slot: string | undefined) {
  if (slot !== undefined) focusPart(panel, `[data-army-slot="${slot}"]`)
}

function restoreFocus(panel: Element, focus: SheetFocus) {
  if (focus.rebalance) focusPart(panel, '[data-hero-source-rebalance]')

  if (focus.machine !== undefined) {
    const discard = '[data-war-machine-active="2"]'
    const kind = focus.discard ? discard : `:not(${discard})`
    focusPart(panel, `[data-war-machine="${focus.machine}"]${kind}`)
  }

  focusArmySlot(panel, focus.armySlot)
}

function showCommanderArt(panel: Element, session: HeroSession) {
  const artHost = panel.querySelector('.hero-commander-art')
  if (!artHost) return

  const painted = Boolean(heroIconAtlas())
  if (artHost.querySelector(painted ? 'canvas' : 'img')) return

  if (!painted) {
    showCommanderDockArt(artHost, {
      kind: 'fallback',
      source: COMMANDER_FALLBACK,
    })

    return
  }

  const index = heroOf(session).commanderIcon
  const knownIndex = typeof index === 'number' && Number.isInteger(index)
  if (knownIndex) {
    showCommanderDockArt(artHost, { kind: 'atlas', index })

    return
  }

  clearRenderedNodes(artHost)
}

function chooseTab({ dataset }: HTMLElement, session: HeroSession) {
  const hero = heroOf(session)
  if (session.tab === 'war-machines' && !hero.warMachines) session.tab = 'army'

  if (session.tab === 'sets' && !hero.artifactSets?.length) session.tab = 'worn'

  dataset['inventory'] = session.tab
  const item = listedArtifacts(session).find(
    ({ slot }) => slot === session.selected,
  )
  dataset['artifactSelected'] = String(!!item?.name || !!hero.picked)
}

function settleTroop(session: HeroSession, army: ArmyView, focus: SheetFocus) {
  const { state } = session
  const unit = selectedTroop(session, heroArmyOf(session))
  const splittable =
    !!unit && unit.count >= 2 && !!state.turn && heroOf(session).owned !== false
  if (session.splitActive && !splittable) {
    if (army.editsSplit()) focus.armySlot = String(session.armySlot)

    session.splitActive = false
  }

  if (!unit) session.armySlot = null

  if (unit && unit.count > 1)
    session.splitAmount = Math.max(
      1,
      Math.min(unit.count - 1, session.splitAmount),
    )

  return unit
}

function settleHenchman(session: HeroSession) {
  const { henchmanPending } = session
  const { henchman, id: heroId } = heroOf(session)
  if (
    henchmanPending?.hero !== heroId ||
    henchmanPending?.revision !== henchman?.revision
  )
    session.henchmanPending = null
}

function showArtifactBonuses(grid: HTMLElement, session: HeroSession): void {
  const bonuses = grid.querySelectorAll('[data-artifact-set-bonuses]')
  heroOf(session).artifactSets?.forEach((artifactSet, index) => {
    const host = required(bonuses[index], 'artifact set bonuses')
    showHeroArtifactSetBonuses(host, artifactBonusView(artifactSet, isFrench()))
  })
}

function showHeroInventory(
  panel: HTMLElement,
  session: HeroSession,
  portrait: HeroPortrait,
): HTMLElement {
  const hero = heroOf(session)
  const campaign =
    session.tab === 'skills' ? heroCampaignEffectsView(hero) : null
  const sources = heroNativeSheetSource(session, portrait, campaign !== null)
  renderPreparedNodes(panel, sources)

  const vitals = partOf(panel, '.hero-vitals')
  showHeroSheetVitals(vitals, heroVitalsView(hero))
  showCommanderArt(panel, session)

  const grid = partOf(panel, '.hero-equipment-grid')
  if (campaign) {
    const host = partOf(grid, '[data-hero-campaign-effects]')
    showHeroCampaignEffects(host, campaign)
  }

  return grid
}

export function createHeroView(options: ViewOptions) {
  const { mount, panel, portrait, session } = options
  const army = createArmyView(options)
  const scrollPositions = new Map<string | undefined, number>()
  let tabsScroll = 0

  function saveScroll() {
    const grid = panel.querySelector('.hero-equipment-grid')
    if (grid) scrollPositions.set(panel.dataset['inventory'], grid.scrollTop)

    const tabs = panel.querySelector('.hero-bag-tabs')
    if (tabs) tabsScroll = tabs.scrollLeft
  }

  function render() {
    const { inventory: previous } = panel.dataset
    saveScroll()
    const focus = readFocus(panel)
    chooseTab(panel, session)
    const { tab: activeTab } = session
    const sameArmy = activeTab === 'army' && previous === 'army'
    if (sameArmy && army.drewAnotherHero()) {
      session.armySlot = null
      session.splitActive = false
    }

    const unit = settleTroop(session, army, focus)
    panel.dataset['armySelected'] = String(!!unit)
    if (sameArmy && army.patch(unit)) {
      focusArmySlot(panel, focus.armySlot)

      return
    }

    settleHenchman(session)
    const grid = showHeroInventory(panel, session, portrait)
    if (activeTab === 'sets') {
      showArtifactBonuses(grid, session)
    }

    if (activeTab === 'army') {
      army.mountPanel(grid)
      army.mountDock(grid, unit)
      paintCreaturePortraits(panel)
    }

    grid.scrollTop = scrollPositions.get(activeTab) ?? 0
    partOf(panel, '.hero-bag-tabs').scrollLeft = tabsScroll
    restoreFocus(panel, focus)
  }

  return {
    render,
    refreshDock() {
      if (session.tab === 'army')
        army.refreshDock(selectedTroop(session, heroArmyOf(session)))
    },
    forgetScroll() {
      for (const inventoryTab of ['worn', 'backpack', 'skills', 'army'])
        scrollPositions.set(inventoryTab, 0)
    },
    release() {
      session.destination = null
      if (panel.firstChild) {
        saveScroll()
        clearRenderedNodes(panel)
      }

      mount.hide()
    },
    paint(source: HTMLCanvasElement) {
      const area = session.state.heroWindow?.portrait
      const face = panel.querySelector<HTMLCanvasElement>('.hero-face')
      if (face && area?.w) paintFace(face, source, area)

      const atlas = heroIconAtlas()
      if (atlas) {
        showCommanderArt(panel, session)
        paintHeroIcons(panel, atlas)
      }

      paintArtifactIcons(panel)
    },
  }
}

export type HeroView = ReturnType<typeof createHeroView>
