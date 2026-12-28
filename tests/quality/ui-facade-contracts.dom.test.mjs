import '@testing-library/jest-dom/vitest'
import Button from '@mui/material/Button'
import typescript from 'typescript'
import { expect, it } from 'vitest'
import * as mui from '../../src/ui/components.mjs'
import muiSource from '../../src/ui/components.mjs?raw'
import * as game from '../../src/ui/game-components.mjs'
import gameSource from '../../src/ui/game-components.mjs?raw'
import { RecruitmentRoster } from '../../src/ui/game/recruitment-battle.jsx'
import { GameUIProvider } from '../../src/ui/game/shared.jsx'
import * as native from '../../web/ui/components.mjs'
import nativeSource from '../../web/ui/components.mjs?raw'
import * as material from '../../web/ui/material-components.mjs'
import materialSource from '../../web/ui/material-components.mjs?raw'
import { renderPreparedNodes } from '../../web/ui/render.mjs'

const facades = [
  ['src/ui/components.mjs', muiSource],
  ['src/ui/game-components.mjs', gameSource],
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
