import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import Button from '@mui/material/Button'
import MuiBox from '@mui/material/Box'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { themed } from './themed.mts'
import { keepButtonClasses } from '../../utils/rendered-nodes.mts'
import { restoreReplacedText } from '../../utils/rendered-nodes.mts'
import { forgetDetachedPanels } from '../../utils/detached-panels.mts'
import { isMaterialNodeAlive } from '../../utils/detached-panels.mts'
import { nativeElement, requireNativeElement } from './native-element.mjs'

import type { ReactElement } from 'react'
import type { NativeNodeSnapshot } from '../../utils/rendered-nodes.types.mjs'
import type {
  MountedRoot,
  NativeListener,
  NativeRootRecord,
} from './runtime.types.mjs'

const roots = new Map<Element, MountedRoot>()
const isolated = new Map<Element, NativeRootRecord>()
const owners = new WeakMap<Node, Element>()

let cleanup: MutationObserver | undefined,
  isolatedObserver: MutationObserver | undefined

function remember(root: Element): NativeNodeSnapshot[] {
  const nodesToRestore = [root, ...root.querySelectorAll('*')].map((parent) => {
    const nativeChildren = [...parent.childNodes]
    const children = nativeChildren.filter((child) => {
      const owner = owners.get(child)
      if (owner && owner !== root) {
        return false
      }

      owners.set(child, root)

      return true
    })

    return { parent, children }
  })

  return nodesToRestore
}

function restore(snapshot: readonly NativeNodeSnapshot[]): void {
  for (const { parent, children } of snapshot) {
    for (const child of children) {
      parent.append(child)
    }
  }
}

function watch(): void {
  if (cleanup) {
    return
  }

  cleanup = new MutationObserver((records) => {
    for (const change of records) {
      const changesOpenState =
        change.type === 'attributes' &&
        change.target instanceof HTMLButtonElement &&
        change.target.matches('button[data-mui-component]')

      if (changesOpenState) {
        change.target.classList.toggle('Mui-disabled', change.target.disabled)
      }
    }

    for (const root of roots.keys()) {
      if (!isMaterialNodeAlive(root)) {
        disposeMaterialRoot(root)
      }
    }

    forgetDetachedPanels()
  })
  cleanup.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['disabled'],
  })
}

function renderMount(root: Element, element: ReactElement): MountedRoot {
  watch()
  let mount = roots.get(root)
  if (mount) {
    restoreReplacedText(mount.snapshot)
  } else {
    mount = { react: createRoot(root), snapshot: [] }
    roots.set(root, mount)
  }

  const { react } = mount
  flushSync(() => react.render(themed(element)))
  mount.snapshot = remember(root)

  return mount
}

export function render(root: Element, element: ReactElement): void {
  renderMount(root, element)
}

export function renderScreen(root: Element, screen: ReactElement): void {
  disposeMaterialRoot(root)
  const mount = renderMount(root, screen)
  mount.snapshot = []
}

export function updateScreen(update: () => void): void {
  flushSync(update)
}

export function disposeMaterialRoot(
  host: Element | null,
  restoreDom = true,
): void {
  if (!host) {
    return
  }

  const root = roots.get(host)
  if (root) {
    for (const child of [...roots.keys()]) {
      if (child !== host && host.contains(child)) {
        disposeMaterialRoot(child)
      }
    }

    if (restoreDom) {
      restore(root.snapshot)
    }

    root.react.unmount()
    roots.delete(host)
  }
}

function restoreListeners(
  target: EventTarget,
  listeners: readonly NativeListener[],
): void {
  for (const [type, handler, options] of listeners) {
    target.addEventListener(type, handler, options)
  }
}

export function createMaterialElement(tagName: string = 'div'): Element {
  watch()
  const host = document.createDocumentFragment(),
    listeners: NativeListener[] = [],
    listen = host.addEventListener.bind(host)
  host.addEventListener = (
    type: string,
    handler: EventListenerOrEventListenerObject | null,
    options?: AddEventListenerOptions | boolean,
  ) => {
    listeners.push([type, handler, options])
    listen(type, handler, options)
  }
  const react = createRoot(host)
  const linkOrBox = tagName === 'a' ? Link : MuiBox
  const component = tagName === 'button' ? Button : linkOrBox
  const nodeProps = {
    ...(component === MuiBox ? { component: tagName } : {}),
    ...(tagName === 'button'
      ? { type: 'button', variant: 'outlined', 'data-mui-component': 'Button' }
      : {}),
  }
  const element =
    tagName === 'p'
      ? nativeElement(Typography, { component: 'p', variant: 'body2' })
      : nativeElement(component, nodeProps)
  flushSync(() => react.render(themed(element)))
  const node = requireNativeElement(host.firstElementChild)
  restoreListeners(node, listeners)
  if (node instanceof HTMLButtonElement) {
    keepButtonClasses(node, (props) =>
      flushSync(() => react.render(themed(nativeElement(Button, props)))),
    )
  }

  isolated.set(node, { host, react, connected: false })
  if (!isolatedObserver) {
    isolatedObserver = new MutationObserver(() => {
      for (const [node, record] of isolated) {
        if (node.isConnected) {
          record.connected = true
        } else if (record.connected && !isMaterialNodeAlive(node)) {
          record.host.append(node)
          record.react.unmount()
          isolated.delete(node)
        }
      }
    })
    isolatedObserver.observe(document.body, { childList: true, subtree: true })
  }

  return node
}
