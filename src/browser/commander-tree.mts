import { commanderTreeView } from './commander-tree-model.mjs'
import { getLanguage } from './locale-state.mjs'
import { readMessage, showCommanderTree } from './ui/mui-runtime.mjs'

import type {
  CommanderTree,
  CommanderTreeOptions,
} from './commander-tree.types.mjs'

export { commanderAbilityState } from './commander-tree-model.mjs'
export type { CommanderTree } from './commander-tree.types.mjs'

if (typeof document !== 'undefined') {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./commander-tree.css', import.meta.url).href
  document.head.append(link)
}

export function renderCommanderTree(
  tree: CommanderTree,
  _choices: unknown,
  options: CommanderTreeOptions = {},
): HTMLElement {
  const root = document.createElement('section')
  root.className = 'commander-tree'
  root.setAttribute(
    'aria-label',
    readMessage('commanderTree.title', getLanguage()),
  )
  showCommanderTree(root, commanderTreeView(tree, options))

  return root
}
