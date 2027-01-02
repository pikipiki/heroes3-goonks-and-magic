import type { UpgradeSources } from './creature-upgrades.types.mts'

const DECLARATION = /!#DC\(([^)]+)\)\s*=\s*(-?\d+)\s*;/gu
const ASSIGNMENT = /^!!MA:U(\([^)]+\)|\d+)\/(\([^)]+\)|\d+);/u
const START = '!?FU(tum_SetUpNewUpgrades);'
const FINISH = '!#FU(tum_SetUpNewUpgrades):P;'

function sourceConstants(
  text: string,
  builtins: Readonly<Record<string, number>>,
): Map<string, number> {
  const constants = new Map(Object.entries(builtins))

  for (const [, name, value] of text.matchAll(DECLARATION)) {
    if (name === undefined || value === undefined) {
      throw Error('Missing source constant')
    }

    constants.set(name, Number(value))
  }

  return constants
}

function creatureId(
  token: string,
  constants: ReadonlyMap<string, number>,
): number | undefined {
  if (/^\d+$/u.test(token)) {
    return Number(token)
  }

  const name = token.replace(/^\(|\)$/gu, '')

  return constants.get(name)
}

export function readUnconditionalSourceUpgrades(
  script: string,
  constantText: string,
  builtins: Readonly<Record<string, number>> = {},
): UpgradeSources {
  const constants = sourceConstants(constantText, builtins)
  const start = script.indexOf(START)
  const finish = script.indexOf(FINISH, start)

  if (start < 0 || finish < 0) {
    throw Error('Missing bounded upgrade function')
  }

  let conditionDepth = 0
  const result: UpgradeSources = {
    upgrades: new Map(),
    unresolved: [],
    conditional: [],
  }
  const lines = script.slice(start, finish).split(/\r?\n/u)
  const firstLine = script.slice(0, start).split(/\r?\n/u).length

  for (const [index, rawLine] of lines.entries()) {
    const text = rawLine.trim()

    if (text.startsWith('!!if')) {
      conditionDepth++
      continue
    }

    if (text.startsWith('!!en')) {
      if (!conditionDepth) {
        throw Error('Unbalanced ERM block')
      }

      conditionDepth--
      continue
    }

    const match = ASSIGNMENT.exec(text)

    if (!match) {
      continue
    }

    if (match[1] === undefined || match[2] === undefined) {
      throw Error('Missing upgrade identity')
    }

    const from = creatureId(match[1], constants)
    const target = creatureId(match[2], constants)
    const line = firstLine + index
    const record = { from, to: target, line, text, conditionDepth }

    if (conditionDepth) {
      result.conditional.push(record)
    } else if (from === undefined || target === undefined) {
      result.unresolved.push(record)
    } else {
      result.upgrades.set(from, record)
    }
  }

  if (conditionDepth) {
    throw Error('Unbalanced upgrade function')
  }

  return result
}
