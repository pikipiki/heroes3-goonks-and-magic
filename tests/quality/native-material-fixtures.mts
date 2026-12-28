import { renderMaterialNodes } from '../../src/providers/material/runtime.mjs'
import { renderMaterialNodes as renderBrowserNodes } from '../../web/ui/mui-runtime.mjs'
import { renderPreparedNodes } from '../../generated/web/ui/render.mjs'

import type { renderPreparedNodes as renderTypedNodes } from '../../src/browser/ui/render.mjs'

type NativeRenderOptions = Parameters<typeof renderTypedNodes>[2]

function fixtureNodes(host: Element, fixture: string): DocumentFragment {
  const range = host.ownerDocument.createRange()
  range.selectNodeContents(host)

  return range.createContextualFragment(fixture)
}

export function mountMaterialFixture(
  host: Element,
  fixture: string,
  options?: NativeRenderOptions,
): void {
  const nodes = fixtureNodes(host, fixture)
  if (host instanceof HTMLTemplateElement) {
    host.content.replaceChildren(nodes)

    return
  }

  if (host.matches('select, option, optgroup')) {
    host.replaceChildren(nodes)

    return
  }

  renderMaterialNodes(host, Array.from(nodes.childNodes), options)
}

export function mountPreparedFixture(
  host: Element,
  fixture: string,
  options?: NativeRenderOptions,
): void {
  const nodes = fixtureNodes(host, fixture)
  renderPreparedNodes(host, Array.from(nodes.childNodes), options)
}

export function mountBrowserFixture(
  host: Element,
  fixture: string,
  options?: NativeRenderOptions,
): void {
  const nodes = fixtureNodes(host, fixture)
  renderBrowserNodes(host, Array.from(nodes.childNodes), options)
}
