import '@testing-library/jest-dom/vitest'
import Button from '@mui/material/Button'
import typescript from 'typescript'
import { expect, it } from 'vitest'
import * as mui from '../../src/components/material/components.mts'
import muiSource from '../../src/components/material/components.mts?raw'
import * as game from '../../src/components/game/game-components.mts'
import gameSource from '../../src/components/game/game-components.mts?raw'
import { RecruitmentRoster } from '../../src/components/game/recruitment-battle.mts'
import { GameUIProvider } from '../../src/components/game/shared.js'
import * as native from '../../web/ui/components.mjs'
import nativeSource from '../../web/ui/components.mjs?raw'
import * as material from '../../web/ui/material-components.mjs'
import materialSource from '../../web/ui/material-components.mjs?raw'
import { renderPreparedNodes } from '../../web/ui/render.mjs'

import kitSource from '../../src/components/game/heroes-kit.mts?raw'
import setupSource from '../../src/components/game/setup-hero.mts?raw'
import battleSource from '../../src/components/game/recruitment-battle.mts?raw'
import servicesSource from '../../src/components/game/services.mts?raw'

import runtimeSource from '../../src/providers/material/runtime.mts?raw'

declare const Object: {
  keys: typeof globalThis.Object.keys
  entries(namespace: typeof native): [keyof typeof native, unknown][]
}

const facades: [string, string][] = [
  ['src/providers/material/runtime.mts', runtimeSource],
  ['src/components/game/services.mts', servicesSource],
  ['src/components/game/recruitment-battle.mts', battleSource],
  ['src/components/game/setup-hero.mts', setupSource],
  ['src/components/game/heroes-kit.mts', kitSource],
  ['src/components/material/components.mts', muiSource],
  ['src/components/game/game-components.mts', gameSource],
  ['web/ui/components.mjs', nativeSource],
  ['web/ui/material-components.mjs', materialSource],
]

it.each(facades)(
  'keeps %s limited to re-exports and CSS imports',
  (path, source) => {
    const syntax = typescript.createSourceFile(
      path,
      source,
      typescript.ScriptTarget.Latest,
      false,
      typescript.ScriptKind.JS,
    )

    expect(syntax.statements.length).toBeGreaterThan(0)

    for (const statement of syntax.statements) {
      if (typescript.isExportDeclaration(statement)) {
        expect(statement.moduleSpecifier?.kind).toBe(
          typescript.SyntaxKind.StringLiteral,
        )
      } else {
        expect(typescript.isImportDeclaration(statement)).toBe(true)

        if (
          !('importClause' in statement) ||
          !('moduleSpecifier' in statement)
        ) {
          throw new Error('Expected an import declaration')
        }

        if (
          typeof statement.moduleSpecifier !== 'object' ||
          statement.moduleSpecifier === null
        ) {
          throw new Error('Missing module specifier')
        }

        if (!('text' in statement.moduleSpecifier)) {
          throw new Error('Missing module path')
        }

        expect(statement.importClause).toBeUndefined()
        expect(statement.moduleSpecifier.text).toMatch(/\.css$/)
      }
    }
  },
)

it('preserves the original MUI and game components at the public entry points', () => {
  expect(mui.Button).toBe(Button)
  expect(game.GameUIProvider).toBe(GameUIProvider)
  expect(game.RecruitmentRoster).toBe(RecruitmentRoster)
})

it('keeps the original and extended native entry points compatible', () => {
  expect(Object.keys(native).length).toBeGreaterThan(0)

  for (const [exportName, adapter] of Object.entries(native)) {
    expect(typeof adapter).toBe('function')
    expect(material[exportName]).toBe(adapter)
  }

  expect(material.renderPreparedNodes).toBe(renderPreparedNodes)
})

it('exposes a disabled tonal action with its accessible label', () => {
  const button = material.createTonalButtonSource('Inspect', true)

  expect(button).toBeDisabled()
  expect(button).toHaveAccessibleName('Inspect')
  expect(button).toHaveAttribute('data-ui-variant', 'tonal')
})
