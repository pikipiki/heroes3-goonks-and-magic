import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { createPopupMenu } from '../../web/ui/menu.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

function entry(label: string, role?: string): HTMLButtonElement {
  const button = document.createElement('button')

  button.textContent = label

  if (role) button.setAttribute('role', role)

  return button
}

async function openEntries(
  role: string | undefined,
  entries: HTMLButtonElement[],
): Promise<ReturnType<typeof createPopupMenu>> {
  const anchor = entry('Actions')

  document.body.append(anchor)

  const menu = createPopupMenu({ anchor, role })

  menu.setItems(entries)
  await userEvent.click(anchor)

  return menu
}

const labels = (controls: HTMLElement[]) =>
  controls.map((control) => control.textContent)

it('announces every action of a menu as a menu entry', async () => {
  const menu = await openEntries(undefined, [
    entry('Details'),
    entry('Split'),
    entry('Compact view', 'menuitemcheckbox'),
  ])

  expect(
    labels(within(screen.getByRole('menu')).getAllByRole('menuitem')),
  ).toEqual(['Details', 'Split'])
  expect(
    within(screen.getByRole('menu')).getByRole('menuitemcheckbox').textContent,
  ).toBe('Compact view')
  expect(within(screen.getByRole('menu')).queryByRole('button')).toBeNull()

  menu.setItems([entry('Dismiss')])
  await userEvent.click(screen.getByRole('button', { name: 'Actions' }))

  expect(
    labels(within(screen.getByRole('menu')).getAllByRole('menuitem')),
  ).toEqual(['Dismiss'])

  menu.dispose()
})

it('leaves the choices of a list untouched', async () => {
  const menu = await openEntries('listbox', [
    entry('Castle', 'option'),
    entry('Reset'),
  ])

  expect(
    labels(within(screen.getByRole('listbox')).getAllByRole('option')),
  ).toEqual(['Castle'])
  expect(
    within(screen.getByRole('listbox')).getByRole('button', { name: 'Reset' }),
  ).toBeTruthy()
  expect(within(screen.getByRole('listbox')).queryByRole('menuitem')).toBeNull()

  menu.dispose()
})

it('takes the focus from the previous control before the menu opens', async () => {
  const previous = entry('Selected troop')
  const anchor = entry('Actions')

  document.body.append(previous, anchor)

  const menu = createPopupMenu({ anchor })

  menu.setItems([entry('Manage')])
  previous.focus()

  const focused: (string | null)[] = []

  document.addEventListener(
    'focusin',
    ({ target }) => {
      if (!(target instanceof Element)) {
        throw new Error('Missing focus target')
      }

      return focused.push(target.textContent)
    },
    { once: true },
  )
  menu.show()

  expect(focused).toEqual(['Actions'])

  menu.dispose()
})
