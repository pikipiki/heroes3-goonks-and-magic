import { heroIconAtlas } from './engine/engine-pictures.mjs'
import { readThievesGuild } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showThievesGuild } from './ui/mui-runtime.mjs'
import { useRadarChart } from './ui/radar-chart.mjs'
const GUILD_KIND = 'thieves-guild'
const DIALOG_MODE = 'dialog'
const TITLE_ID = 'town-service-title'
const ICON_SELECTOR = '[data-guild-icon]'
const ICON_SIZE = 48
const ICON_COLUMNS = 8
const NO_INTELLIGENCE = {}
const FIRST_VIEW = {
  guild: NO_INTELLIGENCE,
  view: 'rankings',
  color: null,
  comparison: null,
}
const paintedIcons = new WeakMap()
function keepView({ view, color: inspected, comparison }, guild) {
  const colors = (guild.players ?? []).map((player) => player.color)
  const color = colors.find((entry) => entry === inspected) ?? colors[0] ?? null
  const compared = colors.find((entry) => entry === comparison) ?? null
  return {
    guild,
    view,
    color,
    comparison: compared === color ? null : compared,
  }
}
function createActions(state) {
  function chooseView(view) {
    state.publish({ ...state.read(), view })
  }
  function inspect(color) {
    const current = state.read()
    const comparison = current.comparison === color ? null : current.comparison
    state.publish({ ...current, color, comparison })
  }
  function compare(color) {
    const current = state.read()
    state.publish({
      ...current,
      comparison: current.color === color ? null : color,
    })
  }
  return { chooseView, inspect, compare }
}
function paintIcon(canvas, atlas) {
  const index = Number(canvas.dataset['guildIcon'])
  const painted = paintedIcons.get(canvas)
  if (painted?.atlas === atlas && painted.index === index) {
    return
  }
  const context = required(canvas.getContext('2d'), 'guild icon canvas')
  const left = (index % ICON_COLUMNS) * ICON_SIZE
  const top = Math.floor(index / ICON_COLUMNS) * ICON_SIZE
  context.clearRect(0, 0, ICON_SIZE, ICON_SIZE)
  context.drawImage(
    atlas,
    left,
    top,
    ICON_SIZE,
    ICON_SIZE,
    0,
    0,
    ICON_SIZE,
    ICON_SIZE,
  )
  paintedIcons.set(canvas, { atlas, index })
}
function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'town-service'
  panel.dataset['kind'] = GUILD_KIND
  panel.setAttribute('aria-labelledby', TITLE_ID)
  return panel
}
export function createThievesGuild({ root, command }) {
  const panel = createPanel()
  const state = createStateStore(FIRST_VIEW)
  let signature = ''
  const services = {
    state,
    send: command,
    actions: createActions(state),
    drawRadar: useRadarChart,
  }
  function open() {
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showThievesGuild(panel, services)
    useScreenComponents(panel)
  }
  function close() {
    if (!panel.isConnected) {
      return
    }
    required(useModalBoundary(panel), 'thieves guild boundary').setOpen(false)
    disposeMaterialRoot(panel, false)
    panel.remove()
  }
  function receive(received) {
    const next = JSON.stringify(received ?? NO_INTELLIGENCE)
    if (next === signature) {
      return
    }
    const current = state.read()
    const guild = readThievesGuild(received ?? NO_INTELLIGENCE) ?? current.guild
    signature = next
    panel.dataset['players'] = String(guild.players?.length ?? 0)
    state.publish(keepView(current, guild))
  }
  function update(frame) {
    const { mode, dialogKind, thievesGuild } = frame
    if (mode !== DIALOG_MODE || dialogKind !== GUILD_KIND) {
      close()
      return
    }
    receive(thievesGuild)
    if (!panel.isConnected) {
      open()
    }
  }
  function paint() {
    const atlas = heroIconAtlas()
    if (!panel.isConnected || !atlas) {
      return panel.isConnected
    }
    for (const canvas of panel.querySelectorAll(ICON_SELECTOR)) {
      paintIcon(canvas, atlas)
    }
    return true
  }
  return { update, paint }
}
