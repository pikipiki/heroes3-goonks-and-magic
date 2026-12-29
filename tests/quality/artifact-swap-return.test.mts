import { expect, test, vi } from 'vitest'
import {
  artifactReturnSlot,
  createArtifactSwapReturn,
} from '../../web/artifact-swap-return.mjs'

interface Artifact {
  name: string
}

interface HeroSlot {
  slot: number
  name: string
}

interface BackpackItem {
  slot: number
  allowed: boolean
  name?: string
}

interface HeroWindowSource {
  name?: string
}

interface HeroWindow {
  picked: Artifact | null
  slots: HeroSlot[]
  backpack: BackpackItem[]
}

interface HeroWindowOptions {
  picked?: Artifact | null
  worn?: Artifact
  source?: HeroWindowSource
}

const shield: Artifact = { name: 'Shield' }
const buckler: Artifact = { name: 'Buckler' }

function heroWindow({
  picked = shield,
  worn = buckler,
  source = {},
}: HeroWindowOptions = {}): HeroWindow {
  return {
    picked,
    slots: [{ slot: 4, ...worn }],
    backpack: [
      { slot: 19, allowed: true, ...source },
      { slot: 20, allowed: true },
    ],
  }
}

test('returns the displaced artifact to its source or the first free backpack slot', () => {
  expect(artifactReturnSlot(heroWindow(), 19)).toBe(19)
  expect(
    artifactReturnSlot(heroWindow({ source: { name: 'Crown' } }), 19),
  ).toBe(20)
  expect(artifactReturnSlot(heroWindow(), 7)).toBe(19)

  const full = heroWindow()

  full.backpack = [{ slot: 19, allowed: false }]

  expect(artifactReturnSlot(full, 19)).toBeUndefined()
})

test('ignores moves to empty slots and settles without a picked artifact', () => {
  const command = vi.fn()
  const swap = createArtifactSwapReturn(command)

  expect(swap.settle(heroWindow())).toBe(false)

  swap.begin(19, { slot: 4 }, 'Buckler')

  expect(swap.settle(heroWindow())).toBe(false)

  swap.begin(null, { slot: 4, name: 'Shield' }, 'Buckler')

  expect(swap.settle(heroWindow())).toBe(false)

  swap.begin(19, { slot: 4, name: 'Shield' }, 'Buckler')

  expect(swap.settle(heroWindow({ picked: null }))).toBe(false)
  expect(swap.settle(heroWindow())).toBe(false)
  expect(command).not.toHaveBeenCalled()
})

test('puts the displaced artifact back once the swap is visible', () => {
  const command = vi.fn()
  const swap = createArtifactSwapReturn(command)

  swap.begin(19, { slot: 4, name: 'Shield' }, 'Buckler')

  expect(swap.settle(heroWindow({ picked: buckler, worn: shield }))).toBe(true)
  expect(swap.settle(heroWindow())).toBe(true)
  expect(command).toHaveBeenCalledExactlyOnceWith(62, 19)
  expect(swap.settle(heroWindow())).toBe(true)
  expect(swap.settle(heroWindow({ picked: null }))).toBe(false)
})

test('stops waiting after a bounded number of updates', () => {
  const command = vi.fn()
  const swap = createArtifactSwapReturn(command)

  swap.begin(19, { slot: 4, name: 'Shield' }, 'Buckler')

  const stale = heroWindow({ picked: buckler, worn: shield })

  for (let update = 0; update < 5; update += 1)
    expect(swap.settle(stale)).toBe(true)

  expect(swap.settle(stale)).toBe(false)

  swap.begin(19, { slot: 4, name: 'Shield' }, 'Buckler')

  const full = heroWindow()

  full.backpack = [{ slot: 19, allowed: false, name: 'Crown' }]

  expect(swap.settle(full)).toBe(false)
  expect(command).not.toHaveBeenCalled()
})
