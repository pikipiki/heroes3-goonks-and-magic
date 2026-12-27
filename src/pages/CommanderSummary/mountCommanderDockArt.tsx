import { CommanderDockArt } from '../../components/hero/CommanderDockArt/CommanderDockArt'
import { renderScreen } from '../../ui/runtime.mjs'

import type { CommanderDockArtProps } from '../../components/hero/CommanderDockArt/CommanderDockArt.types'

export function showCommanderDockArt(
  host: Element,
  props: CommanderDockArtProps,
): void {
  renderScreen(host, <CommanderDockArt {...props} />)
}
