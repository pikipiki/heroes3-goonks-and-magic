import typescript from 'typescript'
import { identifiers, trustedNamedImport } from './migration-guard-imports.mts'

import type { SourceFile } from 'typescript'
import type { RequiredCall } from './migration-required-guard.types.mts'
import type { GuardEdit } from './migration-guard-aliases.types.mts'

const PLAYER_FIXTURE = 'tests/quality/hero-exchange-player-fixtures.mts'
const PANEL_BINDING = 'menu.panel === null ? null : within(menu.panel)'

export function guardedPanelEdits(
  proposed: SourceFile,
  target: string,
  calls: readonly RequiredCall[],
): GuardEdit[] {
  if (
    target !== PLAYER_FIXTURE ||
    !trustedNamedImport(proposed, 'within', 'storybook/test')
  ) {
    return []
  }

  const [binding, ...references] = identifiers(proposed, 'area')
  if (!binding || !references.length) {
    return []
  }

  const declaration = binding.parent
  if (
    !typescript.isVariableDeclaration(declaration) ||
    declaration.name !== binding
  ) {
    return []
  }

  const initializer = declaration.initializer
  if (!initializer || !typescript.isConditionalExpression(initializer)) {
    return []
  }

  if (initializer.getText(proposed) !== PANEL_BINDING) {
    return []
  }

  const guardedValues = new Set(calls.map((call) => call.arguments[0]))
  if (!references.every((reference) => guardedValues.has(reference))) {
    return []
  }

  const start = initializer.getStart(proposed)
  const stop = initializer.whenFalse.getStart(proposed)

  return [{ start, end: stop, text: '' }]
}
