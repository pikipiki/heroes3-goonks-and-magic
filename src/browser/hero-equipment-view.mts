import { heroIconAtlas } from './engine/engine-pictures.mjs'
import { paintCreaturePortraits } from './creature-portraits.mjs'
import { paintArtifactIcons } from './artifact-icons.mjs'
import { createHeroArtifactCard } from './hero-artifact-card.mjs'
import { createHeroArtifactInventory } from './hero-artifact-inventory.mjs'
import { createArmyView, focusPart, partOf } from './hero-army-view.mjs'
import { settleHeroHenchman } from './hero-henchman-actions.mjs'
import {
  heroArmyOf,
  heroOf,
  listedArtifacts,
  selectedTroop,
} from './hero-sheet-data.mjs'
import { heroSheetMarkup } from './hero-sheet-markup.mjs'
import { activeHeroSheetTab } from './hero-sheet-shell-navigation.mjs'
import { heroIcon } from './hero-skills-markup.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import type {
  HeroArtifactActions,
  HeroArtifactCardBoundary,
} from './hero-artifact-card.types.mjs'
import type { HeroArtifactInventoryBoundary } from './hero-artifact-inventory.types.mjs'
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
  readonly artifactActions: HeroArtifactActions
  readonly onUpgradeAll: () => void
}

const gameWidth = 800
const gameHeight = 600
const faceWidth = 58
const faceHeight = 64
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
  const art = panel.querySelector('.hero-commander-art')
  if (!art) return

  const painted = Boolean(heroIconAtlas())
  if (art.querySelector(painted ? 'canvas' : 'img')) return

  renderMarkup(
    art,
    painted
      ? heroIcon(heroOf(session).commanderIcon)
      : '<img src="./web/h3-theme/commander/defense.svg" alt="" width="24" height="24">',
  )
}

function chooseTab({ dataset }: HTMLElement, session: HeroSession) {
  const hero = heroOf(session)
  session.tab = activeHeroSheetTab(session)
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

function paintHeroSheet(
  panel: HTMLElement,
  session: HeroSession,
  source: HTMLCanvasElement,
): void {
  const area = session.state.heroWindow?.portrait
  const face = panel.querySelector<HTMLCanvasElement>('.hero-face')
  if (face && area?.w) {
    paintFace(face, source, area)
  }

  const atlas = heroIconAtlas()
  if (atlas) {
    showCommanderArt(panel, session)
    paintHeroIcons(panel, atlas)
  }

  paintArtifactIcons(panel)
}

function refreshHeroDock(
  { session, mount, panel }: ViewOptions,
  army: ArmyView,
  artifact: HeroArtifactCardBoundary,
  artifactInventory: HeroArtifactInventoryBoundary,
): void {
  if (session.tab === 'army') {
    army.refreshDock(selectedTroop(session, heroArmyOf(session)))

    return
  }

  if (!mount.mounted) {
    artifactInventory.unmount()
    artifact.unmount()

    return
  }

  const grid = panel.querySelector('.hero-equipment-grid')
  if (grid) {
    artifactInventory.mount(grid)
    artifact.mount(grid)
  }
}

export function createHeroView(options: ViewOptions) {
  const { artifactActions, mount, panel, portrait, session } = options
  const { selectSlot } = artifactActions
  const army = createArmyView(options)
  const artifact = createHeroArtifactCard(session, artifactActions)
  const artifactInventory = createHeroArtifactInventory(session, selectSlot)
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
    const { tab } = session
    const sameArmy = tab === 'army' && previous === 'army'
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

    settleHeroHenchman(session)
    const artifactSlot = artifactInventory.readFocus()
    const artifactFocus = artifact.readFocus()
    artifactInventory.unmount()
    artifact.unmount()
    artifactActions.resetCombination()
    renderMarkup(panel, heroSheetMarkup(session, portrait))
    showCommanderArt(panel, session)
    const grid = partOf(panel, '.hero-equipment-grid')
    if (tab === 'army') {
      army.mountPanel(grid)
      army.mountDock(grid, unit)
      paintCreaturePortraits(panel)
    }

    if (mount.mounted) {
      artifactInventory.mount(grid)
      artifact.mount(grid)
    }

    grid.scrollTop = scrollPositions.get(tab) ?? 0
    partOf(panel, '.hero-bag-tabs').scrollLeft = tabsScroll
    restoreFocus(panel, focus)
    artifactInventory.restoreFocus(artifactSlot)
    artifact.restoreFocus(artifactFocus)
  }

  return {
    render,
    refreshArtifactCard: artifact.refresh,
    refreshDock() {
      refreshHeroDock(options, army, artifact, artifactInventory)
    },
    forgetScroll() {
      for (const tab of ['worn', 'backpack', 'skills', 'army'])
        scrollPositions.set(tab, 0)
    },
    release() {
      session.destination = null
      artifactInventory.unmount()
      artifact.unmount()
      if (panel.firstChild) {
        saveScroll()
        renderMarkup(panel, '')
      }

      mount.hide()
    },
    paint(source: HTMLCanvasElement) {
      paintHeroSheet(panel, session, source)
    },
  }
}

export type HeroView = ReturnType<typeof createHeroView>
