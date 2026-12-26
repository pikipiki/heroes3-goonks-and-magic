import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TroopEquipmentStats } from './TroopEquipmentStats'

it('affiche les statistiques avec leurs retours à la ligne', () => {
  const stats = ['ATK 12 · DEF 8 · HP 40 · SPD 5', 'Magic damage −20%'].join(
    '\n',
  )

  render(<TroopEquipmentStats stats={stats} />)

  expect(screen.getByRole('paragraph')).toHaveTextContent(
    'ATK 12 · DEF 8 · HP 40 · SPD 5',
  )
  expect(screen.getByRole('paragraph').textContent).toBe(stats)
  expect(screen.getByRole('paragraph')).toHaveClass(
    'troop-effective',
    'MuiTypography-body2',
  )
})
