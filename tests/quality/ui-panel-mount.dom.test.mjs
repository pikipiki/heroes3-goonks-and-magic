import { mountPreparedFixture } from './native-material-fixtures.mts'
import { afterEach, expect, it } from 'vitest'
import { screen, waitFor } from 'storybook/test'
import {
  createPanelMount,
  installScreenComponents,
} from '../../web/ui/material-components.mjs'
import { useModalBoundary } from '../../web/ui/modal-boundary.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

function mountedPanel() {
  const container = document.createElement('main')
  const following = document.createElement('p')
  const panel = document.createElement('section')

  panel.setAttribute('aria-label', 'Orders')
  document.body.append(container)

  const mount = createPanelMount(panel, container)

  container.append(following)
  mountPreparedFixture(panel, '<button type="button">Confirm</button>')

  return { container, following, mount, panel }
}

it('keeps the same controls and position while a panel leaves and returns', async () => {
  const { container, following, mount, panel } = mountedPanel()

  expect(mount.mounted).toBe(false)
  expect(screen.queryByRole('button')).toBeNull()

  mount.toggle(true)
  mount.show()

  const confirm = screen.getByRole('button', { name: 'Confirm' })

  expect(panel.nextElementSibling).toBe(following)

  mount.toggle(false)
  mount.hide()
  container.append(document.createElement('hr'))
  await waitFor(() => expect(screen.queryByRole('button')).toBeNull())

  mount.show()

  expect(screen.getByRole('button', { name: 'Confirm' })).toBe(confirm)
  expect(panel.nextElementSibling).toBe(following)
})

it('does not return a dismissed dialog when its closing animation ends', async () => {
  const { mount, panel } = mountedPanel()

  panel.setAttribute('aria-modal', 'true')
  panel.getClientRects = () => [panel.getBoundingClientRect()]
  useModalBoundary(panel)
  mount.show()
  await screen.findByRole('dialog', { name: 'Orders' })

  mount.hide()

  expect(panel.isConnected).toBe(false)

  await waitFor(() =>
    expect(screen.queryByRole('presentation', { hidden: true })).toBeNull(),
  )

  expect(panel.isConnected).toBe(false)
})
