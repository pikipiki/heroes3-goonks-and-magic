import '@testing-library/jest-dom/vitest'
import { screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { createMobileShell } from '../../generated/web/mobile-shell.mjs'
import { disposeMaterialRoot } from '../../src/main.tsx'

afterEach(() => {
  const shell = screen.queryByRole('region', { name: /Heroes Goonk/u })

  if (shell) {
    disposeMaterialRoot(shell, false)
    shell.remove()
  }
})

it('mounts the game surfaces, navigation and recruitment fields for the native bridge', () => {
  const shell = createMobileShell('fr')

  document.body.append(shell)

  expect(
    screen.getByRole('region', { name: 'Heroes Goonk tactile' }),
  ).toHaveAttribute('data-mode', 'menu')
  expect(
    screen.getByRole('navigation', { name: 'Actions du jeu' }),
  ).toBeVisible()
  expect(
    screen.getByRole('spinbutton', { name: 'Quantité à recruter' }),
  ).toHaveAttribute('min', '0')
  expect(
    screen.getByRole('slider', { name: 'Ajuster le recrutement' }),
  ).toHaveAttribute('step', '1')
  expect(screen.getByLabelText('Scène de jeu tactile')).toHaveAttribute(
    'id',
    'mobile-scene',
  )
  expect(
    screen.getByLabelText('Vue d’ensemble du champ de bataille'),
  ).toHaveAttribute('width', '192')
  expect(screen.getByRole('status')).toBeInTheDocument()
})

it('provides the mobile action buttons and the labelled panel header', () => {
  const shell = createMobileShell('en')

  document.body.append(shell)

  const team = screen.getByRole('group', { name: 'Team commands' })
  const panel = screen.getByRole('dialog')

  expect(
    within(team).getByRole('button', { name: 'Enable auto combat' }),
  ).toHaveAttribute('aria-pressed', 'false')
  expect(within(team).getByRole('button', { name: 'Retreat' })).toHaveAttribute(
    'data-ui',
    'battle-retreat',
  )
  expect(
    within(panel).getByRole('button', { name: 'Close the panel' }),
  ).toHaveAttribute('data-ui', 'close-sheet')
  expect(panel).toHaveAttribute('aria-labelledby', 'sheet-title')
})
