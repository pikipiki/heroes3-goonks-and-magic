import { execFileSync } from 'node:child_process'
import { mkdtemp, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const ally = {
  id: 98,
  stackId: 1,
  name: 'Gnoll',
  count: 12,
  attack: 4,
  defense: 6,
  currentHealth: 5,
  maximumHealth: 6,
  health: 6,
  speed: 5,
  x: 102,
  y: 196,
  enemy: false,
}
const enemy = {
  ...ally,
  id: 99,
  stackId: 2,
  name: 'Enemy',
  count: 7,
  x: 718,
  enemy: true,
  canShootAt: true,
  canMeleeAt: true,
}
export const battleCells = Array.from({ length: 165 }, (_cell, index) => {
  const row = Math.floor(index / 15)
  const column = (index % 15) + 1
  return {
    hex: row * 17 + column,
    x: 36 + (row % 2 === 0 ? 22 : 0) + 44 * column,
    y: 112 + 42 * row,
    kind: 0,
    reachable: true,
    actionLabel: 'Move',
  }
})
export const battle = {
  mode: 'battle',
  canAct: true,
  round: 1,
  activeStack: 1,
  activeUnit: ally,
  canAutoCombat: true,
  canRetreat: true,
  heroHasSpellbook: true,
  heroCanCast: true,
  battleCells,
  battleUnits: [ally, enemy],
}
export async function readReference(revision) {
  const folder = await mkdtemp(path.join(tmpdir(), 'goonk-battle-reference-'))
  const archive = execFileSync('git', ['archive', revision, 'web'], {
    maxBuffer: 2 ** 30,
  })
  execFileSync('tar', ['-x', '-C', folder], { input: archive })
  const names = await readdir(path.join(folder, 'web'), { recursive: true })
  const overrides = Object.fromEntries(
    names
      .filter((name) => /\.(?:mjs|css)$/.test(name))
      .map((name) => [name, path.join(folder, 'web', name)]),
  )
  return { folder, overrides }
}
