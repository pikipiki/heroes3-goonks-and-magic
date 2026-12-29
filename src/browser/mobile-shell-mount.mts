import { standardizeBackButtons } from './back-buttons.mjs'
import { createMobileShell } from './mobile-shell.mjs'
import { anchorMobileViewport } from './mobile-viewport.mjs'
import { required } from './required-value.mjs'
import { createRootSize } from './root-size.mjs'
import { createPanelMount, createUIElement } from './ui/material-components.mjs'

import type { MobileShellMount } from './mobile-shell-mount.types.mjs'

export function mountMobileShell(): MobileShellMount {
  document.documentElement.classList.add('goonk-mobile')
  const root = createMobileShell('fr')
  document.body.append(root)
  const sheet = required(
    root.querySelector<HTMLElement>('.mobile-sheet'),
    'mobile sheet',
  )
  const body = required(
    sheet.querySelector<HTMLElement>('.sheet-body'),
    'mobile sheet body',
  )
  const sheetMount = createPanelMount(sheet, root)
  standardizeBackButtons()
  const rootSize = createRootSize(root)
  const viewportFrame = document.createElement('div')
  viewportFrame.id = 'mobile-viewport'
  root.before(viewportFrame)
  viewportFrame.append(root)
  const viewportAnchor = anchorMobileViewport(viewportFrame)
  const townZoom = createUIElement('button')
  townZoom.className = 'town-zoom-control'
  townZoom.dataset.ui = 'town-view'
  const play = required(root.querySelector('.mobile-play'), 'mobile play area')
  play.append(townZoom)

  return { root, sheet, body, sheetMount, rootSize, viewportAnchor, townZoom }
}
