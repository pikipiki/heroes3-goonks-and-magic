import { mountPreparedFixture } from './native-material-fixtures.mts'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  createUIElement,
  detachUIPanel,
  useScreenComponents,
} from '../../web/ui/material-components.mjs'

const settle: () => Promise<void> = () =>
  new Promise<void>((resolve) => queueMicrotask(resolve))

async function settleObservers(): Promise<void> {
  for (let turn = 0; turn < 6; turn++) await settle()
}

function mountPanel(): {
  owner: HTMLElement
  panel: HTMLDivElement
  dialog: HTMLDialogElement
  save: HTMLButtonElement
  onSave: ReturnType<typeof vi.fn>
} {
  const owner = document.createElement('section')
  const panel = document.createElement('div')
  const dialog = document.createElement('dialog')
  const save = createUIElement('button')
  const onSave = vi.fn()

  save.textContent = 'Save'
  save.addEventListener('click', onSave)
  mountPreparedFixture(dialog, '<h2>Choose a castle</h2><button>Close</button>')
  panel.append(save, dialog)
  useScreenComponents(dialog)

  return { owner, panel, dialog, save, onSave }
}

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

it('keeps the controls and dialogs of an unmounted panel until it returns', async () => {
  const { owner, panel, dialog, save, onSave } = mountPanel()

  owner.append(panel)
  document.body.append(owner)
  await settleObservers()

  detachUIPanel(panel, owner)
  await settleObservers()

  expect(panel.isConnected).toBe(false)
  expect(dialog.textContent).toContain('Choose a castle')

  owner.append(panel)
  await settleObservers()
  save.click()

  expect(onSave).toHaveBeenCalledOnce()

  dialog.showModal()

  expect(dialog.open).toBe(true)

  dialog.close()
})

it('keeps a panel nested in another unmounted panel', async () => {
  const { owner, panel, dialog } = mountPanel()
  const page = document.createElement('main')

  owner.append(panel)
  page.append(owner)
  document.body.append(page)
  await settleObservers()

  detachUIPanel(panel, owner)
  detachUIPanel(owner, page)
  await settleObservers()

  expect(dialog.textContent).toContain('Choose a castle')

  page.append(owner)
  owner.append(panel)
  await settleObservers()
  dialog.showModal()

  expect(dialog.open).toBe(true)

  dialog.close()
})

it.each<'mounted once' | 'never mounted'>(['mounted once', 'never mounted'])(
  'releases a panel %s when its owner leaves the page',
  async (history) => {
    const { owner, panel, dialog } = mountPanel()

    if (history === 'mounted once') owner.append(panel)

    document.body.append(owner)

    if (history === 'mounted once') await settleObservers()

    detachUIPanel(panel, owner)
    await settleObservers()

    expect(dialog.childElementCount).toBeGreaterThan(0)

    owner.remove()
    await settleObservers()

    expect(dialog.childElementCount).toBe(0)
    expect(panel.contains(dialog)).toBe(false)
  },
)
