import { resolve } from 'node:path'

import typescript from 'typescript'

import { expect, test } from 'vitest'

import { forwardedParameterType } from './infer-forwarded-parameter.mts'
import {
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const FILENAME = resolve(import.meta.dirname, 'forwarding-probe.mts')
const OPTIONS = compilerOptions()

test.each([
  ['button.lookup(name)', 'string | RegExp'],
  ['button.repeat(name, name)', undefined],
  ['button.accept(name)', undefined],
])('recognizes safe forwarded parameters in %s', (expression, expected) => {
  const fixture = `
declare const button: {
  lookup(name: string | RegExp): void
  repeat(left: string, right: string): void
  accept(value: unknown): void
}
export const select = (name) => ${expression}
`
  const project = virtualProject(new Map([[FILENAME, fixture]]), OPTIONS)
  const source = project.getSourceFile(FILENAME)
  const statement = source?.statements
    .filter(typescript.isVariableStatement)
    .at(-1)
  const declaration = statement?.declarationList.declarations[0]
  const select = declaration?.initializer

  if (!select || !typescript.isArrowFunction(select)) {
    throw new Error('Missing forwarded parameter fixture')
  }

  const [parameter] = select.parameters

  if (!parameter) {
    throw new Error('Missing forwarded parameter')
  }

  expect(forwardedParameterType(parameter, project.getTypeChecker())).toBe(
    expected,
  )
})
