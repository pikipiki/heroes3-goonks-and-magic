import { screen, waitFor } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { openMaterialStatus } from '../../src/ui/runtime.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'

const progress = () => screen.queryByRole('progressbar')

it('shows a wait, then a choice, and leaves nothing behind', async () => {
  const leave = vi.fn()
  const resume = vi.fn()
  const leaving = { label: 'Return to menu', onClick: leave }
  const status = openMaterialStatus({
    title: 'Connection lost',
    message: 'Trying again',
    busy: true,
    actions: [leaving],
  })
  expect(screen.getByRole('dialog', { name: 'Connection lost' })).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe('Trying again')
  expect(progress()).not.toBeNull()

  status.update({
    title: 'Match open elsewhere',
    message: 'Your place is in use',
    busy: false,
    actions: [
      leaving,
      { label: 'Resume here', primary: true, onClick: resume },
    ],
  })
  expect(screen.getByRole('status').textContent).toBe('Your place is in use')
  expect(progress()).toBeNull()
  await setupUser().click(screen.getByRole('button', { name: 'Resume here' }))
  expect(resume).toHaveBeenCalledOnce()
  expect(leave).not.toHaveBeenCalled()

  status.close()
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull(),
  )
})
