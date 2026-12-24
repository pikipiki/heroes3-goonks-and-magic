import { screen, userEvent } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { mountScreen } from '../../../../tests/quality/screen-fixture.mjs'
import { ScreenHeader } from './ScreenHeader'

it.each([
  [undefined, 'ui-screen-header'],
  [
    'campaign-catalogue-controls',
    'ui-screen-header campaign-catalogue-controls',
  ],
])('names the screen and closes it once (%s)', async (className, expected) => {
  const onClose = vi.fn()
  mountScreen(
    <ScreenHeader
      title="Campagnes"
      hint="Choisis une campagne."
      closeLabel="Fermer"
      onClose={onClose}
      {...(className ? { className } : {})}
    />,
  )
  expect(screen.getByRole('banner').className).toContain(expected)
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'Campagnes',
  )
  expect(screen.getByText('Choisis une campagne.')).toBeTruthy()
  await userEvent.setup().click(screen.getByRole('button', { name: 'Fermer' }))
  expect(onClose).toHaveBeenCalledOnce()
})
