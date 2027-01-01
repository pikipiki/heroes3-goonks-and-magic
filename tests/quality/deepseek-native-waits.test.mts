import { resolve } from 'node:path'
import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { nativeWaitDraft } from './deepseek-native-waits.mts'
import {
  compilerOptions,
  compilerDiagnostics,
  virtualProject,
} from './mechanical-typescript-project.mts'

const TARGET = 'work/browser-tests/preview-native-e2e.mts'
const PAGE =
  "import { chromium } from 'playwright-core'\nconst page=await (await chromium.launch()).newPage()\n"
const HELPER =
  'const wait=(predicate, argument)=>page.waitForFunction(predicate,argument,{timeout:90000})'
const TIMED =
  'const wait=(check, value, limit=90000)=>page.waitForFunction(check,value,{timeout:limit})'
const SINGLE =
  'const wait=check=>page.waitForFunction(check,null,{timeout:90000})'
const PROBE = 'await wait(({width})=>width>0,{width:2})'
const MISSING = 'await wait((width:number)=>width>0)'
const ROOT = resolve(import.meta.dirname, '../..')

test.each([HELPER, TIMED, SINGLE])(
  'preserves executable code in %s',
  (helper) => {
    const source = PAGE + helper
    const candidate = nativeWaitDraft(source, TARGET)

    expect(candidate).not.toBe(source)
    expect(sameErasedModule(source, candidate)).toBe(true)
    expect(nativeWaitDraft(candidate, TARGET)).toBe(candidate)
  },
)

test.each([
  'const wait = (check,value) => page.waitForFunction(value,check)',
  'const wait = (check,value) => page.evaluate(check,value)',
  'const wait = (check = always) => page.waitForFunction(check,null)',
  'const wait = (check,value,limit=read())=>page.waitForFunction(check,value,{timeout:limit})',
  'const wait = (check:()=>boolean) => page.waitForFunction(check,null)',
  'const wait = (check) => { return page.waitForFunction(check,null) }',
  'const wait = (...args) => page.waitForFunction(...args)',
  'const other = check => page.waitForFunction(check,null)',
])('does not rewrite unrelated signatures in %s', (helper) => {
  const source = PAGE + helper

  expect(nativeWaitDraft(source, TARGET)).toBe(source)
})

test('leaves other scopes and ambiguous bindings unchanged', () => {
  const source = PAGE + HELPER
  const duplicate = source + '; function example(){' + SINGLE + '}'

  expect(nativeWaitDraft(source, 'tests/quality/test.mts')).toBe(source)
  expect(nativeWaitDraft(duplicate, TARGET)).toBe(duplicate)
  expect(nativeWaitDraft(HELPER, TARGET)).toBe(HELPER)
})

test('requires a value when the predicate expects an argument', () => {
  const good = resolve(ROOT, TARGET)
  const invalid = resolve(ROOT, 'work/browser-tests/invalid-native-e2e.mts')
  const helper = nativeWaitDraft(PAGE + HELPER, TARGET)
  const examples = new Map([
    [good, helper + ';await wait(()=>true);' + PROBE],
    [invalid, helper + ';' + MISSING],
  ])
  const project = virtualProject(examples, compilerOptions())

  const diagnostics = compilerDiagnostics(project)

  expect(diagnostics.get(good)).toBeUndefined()
  expect(diagnostics.get(invalid)).toHaveLength(1)
  expect(diagnostics.get(invalid)?.[0]).toContain('TS2345')
})

const GOLD_READ =
  'const gold=await page.evaluate(()=>goonkMobileState.resources[6])'
const GOLD_WAIT =
  "await wait(gold=>goonkMobileState.mode==='map'&&goonkMobileState.resources[6]>gold,gold)"
const REWARD = [PAGE, HELPER, GOLD_READ, GOLD_WAIT].join(';')

test('checks the initial gold before the native reward comparison', () => {
  const candidate = nativeWaitDraft(REWARD, TARGET)

  expect(candidate).toContain('if (gold === undefined)')
  expect(guardedMigrationDifference(REWARD, candidate, TARGET)).toBeUndefined()
  expect(nativeWaitDraft(candidate, TARGET)).toBe(candidate)
})

test.each([
  REWARD.replace('resources[6]', 'resources[5]'),
  REWARD.replace('>gold', '<gold'),
  REWARD.replace(',gold)', ',other)'),
  REWARD + ';' + GOLD_WAIT,
])('leaves other reward checks intact in %s', (source) => {
  const candidate = nativeWaitDraft(source, TARGET)

  expect(candidate).not.toContain('if (gold === undefined)')
  expect(sameErasedModule(source, candidate)).toBe(true)
})
