import { screen, within } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import {
  applyScreenComponents,
  installScreenComponents,
} from '../../web/ui/screen.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

function mount(className: string, markup: string, kind?: string): HTMLElement {
  const app = document.createElement('div')

  app.id = 'mobile-app'

  const root = document.createElement('section')

  root.className = className

  if (kind) root.dataset.kind = kind

  root.innerHTML = markup
  app.append(root)
  document.body.append(app)
  applyScreenComponents(root)

  return root
}

it('ignores the synthetic close while its native exit is disabled or gone', () => {
  const lobby = mount(
    'dialog-presentation',
    '<header><h2>Commander</h2></header><footer><button data-dialog-confirm>OK</button></footer>',
    'commander',
  )
  const clicks: string[] = []
  const exit = screen.getByText('OK')

  exit.addEventListener('click', () => clicks.push('confirm'))

  const close = within(lobby).getByRole('button', {
    name: /^(?:Close|Fermer)/u,
  })

  close.click()

  expect(clicks).toEqual(['confirm'])

  if (!(exit instanceof HTMLButtonElement)) {
    throw new Error('Expected button')
  }

  exit.disabled = true
  close.click()
  exit.remove()
  close.click()

  expect(clicks).toEqual(['confirm'])
})

it('keeps a relabelled header return as the single close', () => {
  const login = mount(
    'online-login',
    '<form><header><h2>Login</h2><button data-close>Back</button></header><button type="submit">Go</button></form>',
  )
  const close = within(login).getAllByRole('button')[0]

  if (close === undefined) {
    throw new Error('Missing close button')
  }

  expect(close.dataset.uiHeaderClose).toBe('true')

  close.textContent = 'Back'
  applyScreenComponents(login)

  expect(close.textContent).toBe('✕')

  if (close.parentElement === null) {
    throw new Error('Missing parent element')
  }

  expect(close.parentElement.tagName).toBe('HEADER')
})

it('leaves docked returns and statuses in place on repeat', () => {
  const sheet = mount(
    'mobile-sheet',
    '<header class="sheet-head"><h2>Recruit</h2><button data-ui="close-sheet">✕</button></header><div class="wrap"><div class="recruit-batch-actions"><button data-ui="sheet-back">Back</button></div></div>',
  )

  applyScreenComponents(sheet)

  expect(screen.getAllByText('Back')).toHaveLength(1)

  const tavern = mount(
    'mobile-tavern',
    '<header class="tavern-header"><h2>Tavern</h2><button data-tavern-close>✕</button></header><div class="tavern-heroes"></div><p class="tavern-status">Status</p><div class="tavern-extras"></div>',
  )
  const status = within(tavern).getByText('Status')
  const dock = status.parentElement

  applyScreenComponents(tavern)

  if (dock === null) {
    throw new Error('Missing dock')
  }

  expect(status.parentElement).toBe(dock)
  expect(dock.firstElementChild).toBe(status)
})
