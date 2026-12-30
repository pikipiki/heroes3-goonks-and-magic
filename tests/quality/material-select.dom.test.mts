import { screen, userEvent, waitFor, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { createMaterialSelects } from '../../web/material-select.mjs'

const options =
  '<option value="s">Small</option><option value="l">Large</option>'
let controls: ReturnType<typeof createMaterialSelects>

function show(markup: string): HTMLElement {
  document.body.innerHTML = `<main>${markup}</main>`

  const root = screen.getByRole('main')

  controls = createMaterialSelects(root)
  controls.update()

  return root
}

const field = (name: string) => screen.findByRole('combobox', { name })

const native = (name: string) => screen.getByTestId<HTMLSelectElement>(name)

const list = () => screen.findByRole('listbox')

const closed = () =>
  waitFor(() =>
    expect(
      screen.queryByRole('combobox', { hidden: true, expanded: true }),
    ).toBeNull(),
  )

afterEach(() => {
  screen.getByRole('main', { hidden: true }).replaceChildren()
  controls.update()
  document.body.replaceChildren()
})

it('names each list from its own label', async () => {
  show(`<select aria-label="Map size" name="size">${options}</select>
    <label>Difficulty<select name="level">${options}</select></label>
    <select name="players">${options}</select>
    <label><select name="colour">${options}</select></label>
    <select data-testid="nameless">${options}</select>`)
  await field('Map size')
  await field('Difficulty')
  await field('players')
  await field('colour')

  expect(screen.getAllByRole('combobox')).toHaveLength(5)
  expect(native('nameless').getAttribute('aria-hidden')).toBe('true')
})

it('leaves lists that show several rows to the browser', () => {
  show(`<select size="3" data-testid="rows">${options}</select>
    <select multiple data-testid="several">${options}</select>`)

  expect(native('rows').getAttribute('aria-hidden')).toBeNull()
  expect(native('several').getAttribute('aria-hidden')).toBeNull()
})

it('offers the visible choices and refuses the disabled ones', async () => {
  show(`<select aria-label="Size" data-ui-menu-direction="up">${options}
    <option hidden value="x">Secret</option>
    <option disabled value="h">Huge</option>
    <optgroup disabled label="Later"><option value="g">Giant</option></optgroup>
  </select>`)
  await userEvent.click(await field('Size'))

  const rows = within(await list())

  expect(rows.getAllByRole('option').map((row) => row.textContent)).toEqual([
    'Small',
    'Large',
    'Huge',
    'Giant',
  ])

  for (const name of ['Huge', 'Giant'])
    expect(
      rows.getByRole('option', { name }).getAttribute('aria-disabled'),
    ).toBe('true')
})

it('reports a new choice once and stays silent for the same one', async () => {
  const root = show(
    `<select aria-label="Size" data-testid="size">${options}</select>`,
  )
  const heard = vi.fn<(kind: string, value: string) => void>()

  root.addEventListener('input', () => heard('input', native('size').value))
  root.addEventListener('change', () => heard('change', native('size').value))

  const choose = async (name: string) => {
    await userEvent.click(await field('Size'))

    const rows = within(await list())

    rows.getByRole('option', { name }).click()
    await closed()
  }

  await choose('Small')

  expect(heard).not.toHaveBeenCalled()

  await choose('Large')

  expect(heard.mock.calls).toEqual([
    ['input', 'l'],
    ['change', 'l'],
  ])
  expect((await field('Size')).textContent).toBe('Large')

  native('size').value = 's'
  await choose('Small')

  expect(heard).toHaveBeenCalledTimes(2)
})

it('closes an open list on request', async () => {
  show(`<select aria-label="Size">${options}</select>`)
  await userEvent.click(await field('Size'))
  await list()
  controls.close()
  await closed()
})

it('forgets a removed list and keeps one that only moved', async () => {
  const root =
    show(`<select aria-label="Kept" data-testid="kept">${options}</select>
    <select aria-label="Gone" data-testid="gone">${options}</select>`)

  await field('Gone')
  native('gone').remove()
  document.body.append(native('kept'))
  controls.update()
  await waitFor(() =>
    expect(screen.queryByRole('combobox', { name: 'Gone' })).toBeNull(),
  )
  await field('Kept')
  root.append(native('kept'))
  controls.update()

  expect(screen.getAllByRole('combobox', { name: 'Kept' })).toHaveLength(1)
})
