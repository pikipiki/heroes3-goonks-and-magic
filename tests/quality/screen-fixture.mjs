import { afterEach } from 'vitest'
import { disposeMaterialRoot, renderScreen } from '../../src/main.tsx'

const hosts = new Set()

afterEach(() => {
  for (const host of hosts) disposeMaterialRoot(host, false)
  hosts.clear()
})

export function mountHost() {
  const host = document.createElement('main')
  document.body.replaceChildren(host)
  hosts.add(host)
  return host
}

export function mountScreen(screen) {
  const host = mountHost()
  renderScreen(host, screen)
  return host
}
