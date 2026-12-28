import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, vi } from 'vitest'
import { ThemeProvider } from '@mui/material/styles'
import { heroesReferenceTheme } from '../../src/components/game/heroes-kit.mts'
import { GameUIProvider } from '../../src/components/game/shared.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
export const iconURL = (key) => `/icons/${key}.png`
let activeRoot = null

export async function unmountGameTheme() {
  if (activeRoot) {
    await act(async () => {
      activeRoot.unmount()
    })
    activeRoot = null
  }
}

afterEach(async () => {
  await unmountGameTheme()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

export async function renderInGameTheme(element, language = 'en') {
  await unmountGameTheme()
  const host = document.createElement('div')
  document.body.append(host)
  activeRoot = createRoot(host)
  await act(async () => {
    activeRoot.render(
      createElement(
        ThemeProvider,
        { theme: heroesReferenceTheme },
        createElement(GameUIProvider, { language }, element),
      ),
    )
  })
  return host
}

export async function rerenderInGameTheme(element, language = 'en') {
  await act(async () => {
    activeRoot.render(
      createElement(
        ThemeProvider,
        { theme: heroesReferenceTheme },
        createElement(GameUIProvider, { language }, element),
      ),
    )
  })
}

export async function clickButtonMatching(scope, text) {
  const button = [...scope.querySelectorAll('button')].find((btn) =>
    btn.textContent.includes(text),
  )
  await act(async () => {
    button.click()
  })
}

export async function setInputValue(input, value) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  ).set
  await act(async () => {
    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

export async function chooseMuiSelectOption(combobox, optionText) {
  await act(async () => {
    combobox.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  })
  const option = [...document.querySelectorAll('[role="option"]')].find(
    (item) => item.textContent.includes(optionText),
  )
  await act(async () => {
    option.click()
  })
}
