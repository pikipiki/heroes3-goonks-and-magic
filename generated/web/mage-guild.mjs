import { readMageGuild } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { required } from './required-value.mjs'
import { spellIconURL } from './spell-icons.mjs'
import { townBuildingCardImage } from './town-portrait.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { disposeMaterialRoot, showMageGuild } from './ui/mui-runtime.mjs'
import { createNativeViewport } from './ui/native-viewport.mjs'
const GUILD_MODE = 'mage-guild'
const TOWN_MODE = 'town'
const PRESS_PHASE = 1
const FIRST_LEVEL = 1
const FIRST_VIEW = {
  guild: { town: -1, levels: 0, built: 0 },
  level: FIRST_LEVEL,
  spellId: null,
  classic: false,
}
function keepView(current, guild) {
  const sameTown = guild.town === current.guild.town
  const levelExists = current.level <= Math.max(FIRST_LEVEL, guild.levels)
  return sameTown && levelExists
    ? { ...current, guild }
    : { ...current, guild, level: FIRST_LEVEL, spellId: null }
}
function createPictures(asset) {
  function building({ faction, built }) {
    return townBuildingCardImage(
      { townFaction: faction },
      { key: `mageGuild${Math.max(FIRST_LEVEL, built)}` },
      asset,
    )
  }
  return { building, spell: spellIconURL }
}
function createActions(state, { root, pointer, resetView }) {
  function chooseLevel(level) {
    state.publish({ ...state.read(), level, spellId: null })
  }
  function chooseSpell(spellId) {
    state.publish({ ...state.read(), spellId })
  }
  function press(point) {
    pointer(point, PRESS_PHASE)
  }
  function toggleView() {
    const classic = !state.read().classic
    showViewOn(root, classic)
    resetView()
    state.publish({ ...state.read(), classic })
  }
  return { chooseLevel, chooseSpell, press, toggleView }
}
function showViewOn(root, classic) {
  root.dataset['mageGuildView'] = classic ? 'classic' : 'mobile'
}
export function createMageGuild(options) {
  const { root, command, asset } = options
  const panel = document.createElement('section')
  const state = createStateStore(FIRST_VIEW)
  const services = {
    state,
    send: command,
    actions: createActions(state, options),
    pictures: createPictures(asset),
    attachScene: createNativeViewport(
      required(root.querySelector('#mobile-scene'), 'game scene'),
    ),
  }
  panel.className = 'mobile-mage-guild'
  function open() {
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showMageGuild(panel, services)
    useScreenComponents(panel)
  }
  function close(mode) {
    if (panel.isConnected) {
      disposeMaterialRoot(panel, false)
      panel.remove()
    }
    if (mode === TOWN_MODE) {
      state.publish({ ...state.read(), classic: false })
    }
    delete root.dataset['mageGuildView']
  }
  function update(frame) {
    const { mode, mageGuild } = frame
    if (mode !== GUILD_MODE) {
      close(mode)
      return
    }
    const current = state.read()
    showViewOn(root, current.classic)
    state.publish(keepView(current, readMageGuild(mageGuild) ?? current.guild))
    if (!panel.isConnected) {
      open()
    }
  }
  return {
    update,
    get active() {
      return panel.isConnected && !state.read().classic
    },
  }
}
