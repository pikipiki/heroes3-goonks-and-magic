import { describe, expect, it } from 'vitest'

import { battleCamera } from '../../generated/web/relief/battle/battle-camera.mjs'
import {
  packPieces,
  showPieces,
} from '../../generated/web/relief/battle/siege-drawing.mjs'
import {
  isBehindWall,
  siegePieces,
} from '../../generated/web/relief/battle/siege-pieces.mjs'
import { NUMBERS_PER_PIECE } from '../../generated/web/battle-siege-space.mjs'
import {
  DRAGON,
  SCREEN,
  SIEGE_CELLS,
  WHOLE,
} from './relief/battle-fixtures.mts'

import type {
  ShownPiece,
  SiegeCell,
  SiegePiece,
} from '../../src/browser/relief/contracts/siege.types.mts'

const GATE = 7
const STILL = { x: 0, y: 0 }
const camera = battleCamera({
  screen: SCREEN,
  lean: STILL,
  sight: WHOLE,
  isSiege: true,
})

function pieceNamed(name: string, cells = SIEGE_CELLS): SiegePiece | undefined {
  const pieces: readonly SiegePiece[] = siegePieces(cells)

  return pieces.find((piece) => piece.name === name)
}

function changeGate(change: Partial<SiegeCell>): readonly SiegeCell[] {
  return SIEGE_CELLS.map((cell) =>
    cell.part === GATE ? { ...cell, ...change } : cell,
  )
}

describe('the walls of a siege', () => {
  it('stands each wall as the engine says', () => {
    const breach = pieceNamed('wall-154')
    const damaged = pieceNamed('wall-280')
    const whole = pieceNamed('wall-532')

    expect(breach?.standing).toBeLessThan(damaged?.standing ?? 0)
    expect(damaged?.standing).toBeLessThan(1)
    expect(whole?.standing).toBe(1)
  })

  it('joins each wall to the next one', () => {
    expect(pieceNamed('wall-112')?.finish).toEqual(
      pieceNamed('wall-154')?.origin,
    )
  })

  it('shows the gate closed, lowered or broken', () => {
    const broken = pieceNamed('door', changeGate({ strength: 0 }))
    const lowered = pieceNamed('door', changeGate({ isOpen: true }))

    expect(pieceNamed('door')?.kind).toBe('door')
    expect(lowered).toMatchObject({ kind: 'bridge', standing: 1 })
    expect(broken?.kind).toBe('bridge')
    expect(broken?.standing).toBeLessThan(1)
  })

  it('has no corner tower without its cell', () => {
    const wall = SIEGE_CELLS.filter(({ part }) => part === 2)
    const pieces: readonly SiegePiece[] = siegePieces(wall)

    expect(pieces.map(({ name }) => name)).toEqual(['keep', 'wall-532'])
  })

  it('tells who stands behind the wall', () => {
    expect(isBehindWall({ x: 700, y: 330 }, SIEGE_CELLS)).toBe(true)
    expect(isBehindWall({ x: 300, y: 330 }, SIEGE_CELLS)).toBe(false)
    expect(isBehindWall({ x: 700, y: 330 }, [])).toBe(false)
  })
})

describe('the drawing of the walls', () => {
  it('starts with the lowered bridge, then goes nearer', () => {
    const pieces = siegePieces(changeGate({ isOpen: true }))
    const shown: readonly ShownPiece[] = showPieces(
      pieces,
      [],
      [],
      camera,
      new Map(),
      1,
    )
    const [first, second] = shown

    expect(first?.piece.kind).toBe('bridge')
    expect(second?.piece.name).toBe('keep')
  })

  it('lets the active troop be seen through the wall', () => {
    const hidden = { ...DRAGON, foot: { x: 600, y: 490 } }
    const pieces = siegePieces(SIEGE_CELLS)
    const shown: readonly ShownPiece[] = showPieces(
      pieces,
      [hidden],
      [hidden.name],
      camera,
      new Map(),
      10,
    )
    const clear = shown.filter(({ opacity }) => opacity < 0.5)
    const names = clear.map(({ piece }) => piece.name)

    expect(names).toContain('wall-532')
    expect(names).not.toContain('keep')
  })

  it.each([
    ['clears the wall that hides a waiting troop', { x: 600, y: 490 }, true],
    ['leaves the walls whole far from every troop', { x: 780, y: 100 }, false],
  ])('%s', (_title, foot, isCleared) => {
    const waiting = { ...DRAGON, foot }
    const pieces = siegePieces(SIEGE_CELLS)
    const shown: readonly ShownPiece[] = showPieces(
      pieces,
      [waiting],
      [],
      camera,
      new Map(),
      10,
    )
    const hasClearWall = shown.some(({ opacity }) => opacity < 0.5)

    expect(hasClearWall).toBe(isCleared)
  })

  it('packs a piece for the graphics card', () => {
    const piece = pieceNamed('door')
    const packed = packPieces(piece ? [{ piece, opacity: 0.5 }] : [])
    const [, , , , height, standing, opacity, kind] = packed

    expect(packed).toHaveLength(NUMBERS_PER_PIECE)
    expect([height, standing, opacity, kind]).toEqual([66, 1, 0.5, 2])
  })
})
