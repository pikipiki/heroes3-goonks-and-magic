import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createHeroTransition,
  opensMobileWindow,
  creaturePreviewsReady,
} from '../web/hero-transition.mjs'
import type { TransitionFrame } from './hero-transition.test.types.mts'
test('Equipment opens after a complete presentation frame, using the latest snapshot', () => {
  const shown: TransitionFrame[] = [],
    t = createHeroTransition<TransitionFrame>((s) => shown.push(s))
  t.receive({ mode: 'hero', heroId: 1 }, 'map')
  assert.equal(shown.length, 0)
  assert(t.frame())
  t.receive({ mode: 'hero', heroId: 2 }, 'map')
  assert(!t.frame())
  assert.deepEqual(shown, [{ mode: 'hero', heroId: 2 }])
  assert(!t.pending)
})
test('Leaving or cancelling during entry cannot reopen a stale hero window', () => {
  const shown: TransitionFrame[] = [],
    t = createHeroTransition<TransitionFrame>((s) => shown.push(s))
  t.receive({ mode: 'hero' }, 'map')
  t.frame()
  t.receive({ mode: 'menu' }, 'map')
  assert(!t.frame())
  assert.deepEqual(shown, [{ mode: 'menu' }])
})
test('Updates within the current view and the main menu apply immediately', () => {
  const shown: TransitionFrame[] = [],
    t = createHeroTransition<TransitionFrame>((s) => shown.push(s))
  t.receive({ mode: 'hero', mana: 2 }, 'hero')
  t.receive({ mode: 'menu' }, 'map')
  assert.deepEqual(shown, [{ mode: 'hero', mana: 2 }, { mode: 'menu' }])
})

test('Freeze before the native book renders, ignore stale snapshots, then present mobile directly', () => {
  const shown: TransitionFrame[] = [],
    t = createHeroTransition<TransitionFrame>((s) => shown.push(s))
  t.begin('hero')
  assert(t.frame())
  t.receive({ mode: 'hero' }, 'hero')
  assert(t.frame())
  assert.equal(shown.length, 0)
  t.receive({ mode: 'spellbook', spellbook: { mana: 5 } }, 'hero')
  assert(t.frame())
  assert(!t.frame())
  assert.deepEqual(shown, [{ mode: 'spellbook', spellbook: { mana: 5 } }])
  assert(!t.pending)
})
test('Every adapted window waits for its fresh native presentation', () => {
  for (const mode of [
    'map',
    'battle',
    'spellbook',
    'fort',
    'recruit',
    'creature',
    'town',
    'campaign-scenario',
  ]) {
    const shown: TransitionFrame[] = [],
      t = createHeroTransition<TransitionFrame>((s) => shown.push(s))
    t.receive({ mode }, 'dialog')
    assert(t.frame())
    assert.equal(shown.length, 0)
    assert(!t.frame())
    if (shown[0] === undefined) {
      throw new Error('Missing first frame')
    }
    assert.equal(shown[0].mode, mode)
  }
})
test('A rejected window command releases the previous view and later input still works', () => {
  let time = 0
  const shown: TransitionFrame[] = [],
    t = createHeroTransition<TransitionFrame>((s) => shown.push(s), {
      now: () => time,
    })
  t.begin('battle')
  t.receive({ mode: 'battle', round: 2 }, 'battle')
  assert(t.frame())
  time = 2001
  assert(!t.frame())
  assert(!t.pending)
  t.receive({ mode: 'battle', round: 3 }, 'battle')
  if (shown[0] === undefined) {
    throw new Error('Missing first frame')
  }
  assert.equal(shown[0].round, 3)
})
test('Book and equipment entry/exit commands protect presentation but normal battle actions do not', () => {
  for (const [a, b] of [
    [14, 0],
    [62, 17],
    [55, 0],
    [63, 0],
    [0, 0],
    [54, 0],
    [30, 1],
    [42, 1],
  ] satisfies [number, number][])
    assert(opensMobileWindow(a, b))
  for (const [a, b] of [
    [14, 1],
    [62, 2],
    [12, 0],
    [13, 0],
    [44, 1],
    [34, 0],
    [4, 0],
    [2, 0],
  ] satisfies [number, number][])
    assert(!opensMobileWindow(a, b))
})

test('A town retains the previous view until its artwork is decoded; cancellation stays authoritative', () => {
  let loaded = false
  const shown: TransitionFrame[] = [],
    t = createHeroTransition<TransitionFrame>((s) => shown.push(s), {
      ready: (s) => s.mode !== 'town' || loaded,
    })
  t.receive({ mode: 'town', townName: 'A' }, 'map')
  for (let i = 0; i < 12; i++) assert(t.frame())
  assert.equal(shown.length, 0)
  loaded = true
  assert(t.frame())
  assert(!t.frame())
  if (shown[0] === undefined) {
    throw new Error('Missing first frame')
  }
  assert.equal(shown[0].townName, 'A')
  loaded = false
  t.receive({ mode: 'town', townName: 'B' }, 'town')
  assert(t.frame())
  t.receive({ mode: 'menu' }, 'town')
  loaded = true
  assert(!t.frame())
  const latestFrame = shown.at(-1)
  if (latestFrame === undefined) {
    throw new Error('Missing last frame')
  }
  assert.equal(latestFrame.mode, 'menu')
})

test('A mobile town hall request opens its sheet without waiting for a different native window', () => {
  const shown: TransitionFrame[] = [],
    transition = createHeroTransition<TransitionFrame>(
      (state) => shown.push(state),
      { ready: () => false },
    )
  transition.begin('town')
  transition.receive({ mode: 'town' }, 'town')
  assert(transition.pending)
  const request = { mode: 'town', openTownHall: true }
  transition.receive(request, 'town')
  assert.deepEqual(shown, [request])
  assert(!transition.pending)
})

test('A slow town decode cannot stall the frame transition indefinitely', () => {
  let time = 100
  const shown: TransitionFrame[] = [],
    t = createHeroTransition<TransitionFrame>((s) => shown.push(s), {
      now: () => time,
      ready: () => false,
    })
  t.receive({ mode: 'town', townName: 'Castle' }, 'map')
  assert(t.frame())
  time += 360
  assert(!t.frame())
  assert.equal(shown.length, 1)
  if (shown[0] === undefined) {
    throw new Error('Missing first frame')
  }
  assert.equal(shown[0].townName, 'Castle')
})

// Several built dwellings and a selected variant reproduce the Huawei freeze.
test('Hall updates never wait for untransmitted dwelling previews or duplicate creature IDs', () => {
  const state = {
    mode: 'fort',
    fortSelectedId: 7,
    previewUnits: [
      { id: 7, previewKey: 10, previewAtlas: true },
      { id: 8, previewKey: 20, previewAtlas: true },
      { id: 7, previewKey: 30, previewAtlas: true },
    ],
  }
  assert(!creaturePreviewsReady(state, new Map([[10, {}]])))
  const atlas = new Map([[30, {}]])
  assert(creaturePreviewsReady(state, atlas))
  const shown: TransitionFrame[] = [],
    transition = createHeroTransition<TransitionFrame>((s) => shown.push(s), {
      ready: (s) => creaturePreviewsReady(s, atlas),
    })
  for (let version = 0; version < 10; version++) {
    transition.receive({ ...state, version }, 'fort')
    assert(!transition.frame())
    assert(!transition.pending)
  }
  assert.equal(shown.length, 10)
  assert(
    creaturePreviewsReady({ ...state, fortSelectedId: undefined }, undefined),
    'Initial gallery can open before choosing a preview',
  )
})
test('Recruitment and creature details still wait for all their actual preview images', () => {
  const state = {
    mode: 'recruit',
    previewUnits: [
      { id: 7, previewAtlas: true },
      { id: 8, previewAtlas: true },
    ],
  }
  assert(!creaturePreviewsReady(state, new Map([[7, {}]])))
  assert(
    creaturePreviewsReady(
      state,
      new Map([
        [7, {}],
        [8, {}],
      ]),
    ),
  )
  assert(creaturePreviewsReady({ mode: 'map' }, undefined))
})
