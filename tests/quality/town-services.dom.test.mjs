import { it, expect, vi, afterEach } from 'vitest'

vi.hoisted(() => {
  if (!HTMLImageElement.prototype.decode) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

import { createTownServices } from '../../web/town-services.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  delete window.goonkHeroIconAtlas
  vi.restoreAllMocks()
})

function createPlayRoot() {
  const root = document.createElement('div')
  root.id = 'mobile-app'
  const play = document.createElement('div')
  play.className = 'mobile-play'
  root.append(play)
  document.body.append(root)
  return { root, play }
}

const smithState = {
  mode: 'dialog',
  dialogKind: 'blacksmith',
  blacksmith: {
    unit: { name: 'Ballista & <Bolt>' },
    cost: 2500,
    canBuy: true,
    preview: { x: 10, y: 20, w: 100, h: 80 },
  },
}

it('renders blacksmith and thieves guild town services and paints previews', () => {
  const { root, play } = createPlayRoot()

  let now = 100
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  const commands = []
  const services = createTownServices({
    root,
    command: (...args) => commands.push(args),
  })

  services.update({ mode: 'town' })
  expect(play.querySelector('.town-service')).toBeNull()
  expect(services.paint({ width: 800, height: 600 })).toBe(false)

  services.update(smithState)
  services.update(smithState)
  const panel = play.querySelector('.town-service')
  const drawCalls = []
  const canvas = panel.querySelector('canvas')
  canvas.getContext = () => ({ drawImage: (...args) => drawCalls.push(args) })
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(0)

  now = 250
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(1)

  panel.querySelector('[data-service-buy]').click()
  expect(commands.at(-1)).toEqual([1])
  panel.querySelector('[data-service-back]').click()
  expect(commands.at(-1)).toEqual([0])

  services.update({
    mode: 'dialog',
    dialogKind: 'blacksmith',
    blacksmith: { canBuy: false, alreadyOwned: true },
  })
  expect(panel.textContent).toContain('already owns')
  panel.querySelector('[data-service-buy]').click()
  panel.querySelector('h3').click()
  services.update({
    mode: 'dialog',
    dialogKind: 'blacksmith',
    blacksmith: { canBuy: false, alreadyOwned: false },
  })
  expect(panel.textContent).toContain('visiting hero')
  now = 500
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(1)
  const extraBtn = document.createElement('button')
  panel.append(extraBtn)
  extraBtn.click()
  services.update({
    mode: 'dialog',
    dialogKind: 'thieves-guild',
    thievesGuild: {
      rankCount: 1,
      rows: [{ label: 'Towns', entries: [{ player: 0, text: '1', icon: 2 }] }],
    },
  })
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  const iconCanvas = document.createElement('canvas')
  iconCanvas.dataset.guildIcon = '9'
  const iconDraws = []
  iconCanvas.getContext = () => ({
    clearRect: vi.fn(),
    drawImage: (...args) => iconDraws.push(args),
  })
  panel.append(iconCanvas)
  window.goonkHeroIconAtlas = { width: 384, height: 384 }
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(iconDraws).toHaveLength(1)

  const backBtn = document.createElement('button')
  backBtn.setAttribute('data-service-back', '')
  panel.append(backBtn)
  backBtn.click()
  expect(commands.at(-1)).toEqual([1])
})

it('releases the service commands on exit and restores the current service on return', () => {
  const { root } = createPlayRoot()
  const command = vi.fn()
  const services = createTownServices({ root, command })
  services.update(smithState)
  const panel = root.querySelector('.town-service')
  const previousBuy = panel.querySelector('[data-service-buy]')

  services.update({ mode: 'town' })
  expect(root.querySelector('.town-service')).toBeNull()
  expect(previousBuy.isConnected).toBe(false)
  previousBuy.click()
  expect(command).not.toHaveBeenCalled()
  expect(services.paint({ width: 800, height: 600 })).toBe(false)

  services.update(smithState)
  const currentBuy = root.querySelector('[data-service-buy]')
  expect(currentBuy).not.toBe(previousBuy)
  currentBuy.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(1)
})
