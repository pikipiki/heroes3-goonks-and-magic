import { userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { createTownServices } from '../../web/town-services.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

vi.hoisted(() => {
  HTMLImageElement.prototype.decode ??= () => Promise.resolve()
})

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  localeSession.language = 'en'
})

it.each([
  [
    'fr',
    'Acheter un exemplaire',
    'En stock',
    'La forge est en rupture de stock.',
    'Or insuffisant.',
  ],
  [
    'en',
    'Buy one unit',
    'In stock',
    'The blacksmith is out of stock.',
    'Not enough gold.',
  ],
])(
  'shows stock and supports buying an extra machine in %s',
  async (language, buy, stock, depleted, unaffordable) => {
    localeSession.language = language

    const root = document.createElement('main')
    const play = document.createElement('div')

    play.className = 'mobile-play'
    root.append(play)
    document.body.append(root)

    const command = vi.fn()
    const service = createTownServices({ root, command })

    const update = (key = {}, upgrade) => {
      const fleet = { stock: 2, owned: 1, cost: 1500, canBuy: true, ...key }

      service.update({
        mode: 'dialog',
        dialogKind: 'blacksmith',
        blacksmith: {
          fleet,
          upgrade,
          cost: 1500,
          alreadyOwned: true,
          canBuy: fleet.canBuy,
          unit: { name: 'Ballista' },
        },
      })
    }

    const purchase = () =>
      within(root).getByRole('button', {
        name: (label) => label.startsWith(buy),
      })

    const status = () => within(root).getByRole('status').textContent

    update()

    expect(root.textContent).toContain(`${stock} · 2`)
    expect(purchase().textContent).toBe(buy)

    await userEvent.click(purchase())

    expect(command).toHaveBeenLastCalledWith(1)

    update({ stock: 0, canBuy: false })

    expect(status()).toBe(depleted)

    update({ canBuy: false })

    expect(status()).toBe(unaffordable)

    const upgrade = { level: 2, qualified: true, remaining: 1 }

    update({}, upgrade)
    await userEvent.click(purchase())

    expect(command).toHaveBeenLastCalledWith(118)

    update({ canBuy: false }, upgrade)

    expect(purchase().disabled).toBe(true)
  },
)
