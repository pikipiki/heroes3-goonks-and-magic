import regularAssert from 'node:assert'
import strictAssert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { LoadHookSync, ResolveHookSync } from 'node:module'

const tracePath = process.env['GOONK_NODE_ASSERTION_TRACE']
const suitePath = process.argv[1]
const TEST_ROOT = pathToFileURL(resolve('work/browser-tests') + sep).href
const REPLAY_PROTOCOL = 'goonk-assert:'
const REPLAY_KEY = 'goonk.migration.node-assertions'
const ASSERTION_MODULE = /^(?:node:)?assert(?:\/strict)?$/u
const TEST_MODULE = /\/wog-[a-z-]+-cases\.m[jt]s$/u
const METHODS = new Set([
  'doesNotMatch',
  'doesNotReject',
  'doesNotThrow',
  'deepEqual',
  'deepStrictEqual',
  'equal',
  'fail',
  'ifError',
  'match',
  'notDeepEqual',
  'notDeepStrictEqual',
  'notEqual',
  'notStrictEqual',
  'ok',
  'partialDeepStrictEqual',
  'rejects',
  'strictEqual',
  'throws',
])
const counts = new Map<string, number>()
const completed: string[] = []

function count(name: string): void {
  counts.set(name, (counts.get(name) ?? 0) + 1)
}

function wrap<Original extends object>(
  original: Original,
  name: string,
): Original {
  function trackAssertion(
    target: Original,
    receiver: unknown,
    argumentsList: unknown[],
  ): unknown {
    if (typeof target !== 'function') {
      throw new TypeError('Expected an assertion function')
    }

    const result: unknown = Reflect.apply(target, receiver, argumentsList)

    count(name)
    completed.push(name)

    return result
  }

  return new Proxy(original, { apply: trackAssertion })
}

const assertions = new Map<string, Record<string, unknown>>()

function expose(
  name: string,
  assertion: typeof regularAssert | typeof strictAssert,
): void {
  const values = new Map<PropertyKey, unknown>()
  const members: [string, unknown][] = Object.entries(assertion)
  for (const [member, value] of members) {
    const callable = typeof value === 'function'
    if (member === 'strict') {
      continue
    }

    const isAssertionMethod = callable && METHODS.has(member)
    const replacement = isAssertionMethod
      ? wrap(value, name + '.' + member)
      : value
    values.set(member, replacement)
  }

  const callable = wrap(assertion, name + '.default')

  function readAssertion(
    target: typeof callable,
    property: PropertyKey,
    receiver: unknown,
  ): unknown {
    if (values.has(property)) {
      return values.get(property)
    }

    const result: unknown = Reflect.get(target, property, receiver)

    return result
  }

  const facade = new Proxy(callable, { get: readAssertion })
  values.set('default', facade)
  assertions.set(name, Object.fromEntries(values))
}

const resolveAssertion: ResolveHookSync = (specifier, context, next) => {
  const parent = context.parentURL
  const isRepositoryTest = parent?.startsWith(TEST_ROOT)
  const isModuleTest = parent && TEST_MODULE.test(parent)
  const isTest = isRepositoryTest && isModuleTest
  if (!isTest || !ASSERTION_MODULE.test(specifier)) {
    return next(specifier, context)
  }

  const name = specifier.endsWith('/strict') ? 'strict' : 'regular'
  const resolvedUrl = REPLAY_PROTOCOL + name

  return { shortCircuit: true, url: resolvedUrl }
}

const loadAssertion: LoadHookSync = (resolvedUrl, context, next) => {
  if (!resolvedUrl.startsWith(REPLAY_PROTOCOL)) {
    return next(resolvedUrl, context)
  }

  const provider = resolvedUrl.slice(REPLAY_PROTOCOL.length)
  const values = assertions.get(provider)
  if (!values) {
    throw new Error('Invalid assertion provider')
  }

  const binding =
    'globalThis[Symbol.for(' +
    JSON.stringify(REPLAY_KEY) +
    ')].get(' +
    JSON.stringify(provider) +
    ')'
  const declarations = Object.keys(values).map((member) => {
    if (member === 'default') {
      return 'export default values.default'
    }

    return 'export const ' + member + ' = values.' + member
  })
  const source = ['const values = ' + binding, ...declarations].join('\n')

  return { shortCircuit: true, format: 'module', source }
}

function registerAssertionReplay(destination: string, suite: string): void {
  expose('strict', strictAssert)
  expose('regular', regularAssert)
  const strict = assertions.get('strict')
  const regular = assertions.get('regular')
  if (!strict || !regular) {
    throw new Error('Missing assertion providers')
  }

  strict['strict'] = strict['default']
  regular['strict'] = strict['default']
  Reflect.defineProperty(globalThis, Symbol.for(REPLAY_KEY), {
    value: assertions,
  })
  registerHooks({ resolve: resolveAssertion, load: loadAssertion })
  process.once('exit', () => {
    const record = { suite, completed, assertions: Object.fromEntries(counts) }
    appendFileSync(destination, JSON.stringify(record) + '\n')
  })
}

if (tracePath && suitePath) {
  registerAssertionReplay(tracePath, suitePath)
}
