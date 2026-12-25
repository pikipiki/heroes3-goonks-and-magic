import { createBlacksmith } from './blacksmith.mjs'
import { createThievesGuild } from './thieves-guild-view.mjs'
const DIALOG_MODE = 'dialog'
const BLACKSMITH_KIND = 'blacksmith'
const GUILD_KIND = 'thieves-guild'
export function createTownServices(options) {
  const blacksmith = createBlacksmith(options)
  const thievesGuild = createThievesGuild(options)
  function update(frame) {
    const kind = frame.mode === DIALOG_MODE ? frame.dialogKind : ''
    const forging = kind === BLACKSMITH_KIND
    options.root.toggleAttribute(
      'data-town-service',
      forging || kind === GUILD_KIND,
    )
    if (forging) {
      thievesGuild.update(frame)
      blacksmith.update(frame)
    } else {
      blacksmith.update(frame)
      thievesGuild.update(frame)
    }
  }
  function paint(source) {
    return thievesGuild.paint() || blacksmith.paint(source)
  }
  return { update, paint }
}
