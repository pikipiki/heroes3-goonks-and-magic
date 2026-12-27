import { expect, it } from 'vitest'
import { sameErasedModule } from './check-erased-module.mjs'

it('accepts annotations and type-only imports with the same executable source', () => {
  const original = 'export const total = 3;'
  const candidate =
    'import type { Count } from "./types.mjs"; export const total: Count = 3;'

  expect(sameErasedModule(original, candidate)).toBe(true)
})

it('rejects changed values and changed parsing at a line break', () => {
  const original = 'function total() { return\n3; }'
  const changed = 'function total(): number { return 3; }'

  expect(sameErasedModule(original, changed)).toBe(false)
  expect(sameErasedModule('const total = 3;', 'const total: number = 4;')).toBe(
    false,
  )
})

it('only normalizes the explicitly approved module specifier', () => {
  const original = "import count from './old.mjs';"
  const candidate = "import count from './new.mjs';"
  const approved = new Map([['./new.mjs', './old.mjs']])

  expect(sameErasedModule(original, candidate)).toBe(false)
  expect(sameErasedModule(original, candidate, approved)).toBe(true)
})

it('refuses TypeScript constructs that do more than erase types', () => {
  expect(() => sameErasedModule('', 'enum Role { Hero }')).toThrow()
})

it('normalizes an approved literal dynamic import inside a function', () => {
  const original =
    "export async function load() { return import('./old.mjs'); }"
  const candidate =
    "export async function load() { return import('./new.mjs'); }"
  const allowed = new Map([['./new.mjs', './old.mjs']])

  expect(sameErasedModule(original, candidate, allowed)).toBe(true)
  expect(sameErasedModule(original, candidate)).toBe(false)
})
