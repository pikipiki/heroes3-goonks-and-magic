import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, vi } from 'vitest'
import { ThemeProvider } from '@mui/material/styles'
import { heroesReferenceTheme } from '../../src/components/game/heroes-kit.mts'
import { GameUIProvider } from '../../src/components/game/shared.js'

import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'

declare const globalThis: { IS_REACT_ACT_ENVIRONMENT: boolean }

globalThis.IS_REACT_ACT_ENVIRONMENT = true
export const iconURL = (key: string | number): string => `/icons/${key}.png`
let activeRoot: Root | null = null

export async function unmountGameTheme(): Promise<void> {
  if (activeRoot) {
    await act(async () => {
      if (activeRoot === null) {
        throw new Error('Missing React root')
      }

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

export async function renderInGameTheme(
  element: ReactNode,
  language: 'en' | 'fr' = 'en',
): Promise<HTMLDivElement> {
  await unmountGameTheme()
  const host = document.createElement('div')
  document.body.append(host)
  activeRoot = createRoot(host)
  await act(async () => {
    if (activeRoot === null) {
      throw new Error('Missing React root')
    }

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

export async function rerenderInGameTheme(
  element: ReactNode,
  language: 'en' | 'fr' = 'en',
): Promise<void> {
  await act(async () => {
    if (activeRoot === null) {
      throw new Error('Missing React root')
    }

    activeRoot.render(
      createElement(
        ThemeProvider,
        { theme: heroesReferenceTheme },
        createElement(GameUIProvider, { language }, element),
      ),
    )
  })
}

export async function clickButtonMatching(
  scope: ParentNode,
  text: string,
): Promise<void> {
  const button = [...scope.querySelectorAll('button')].find((btn) =>
    btn.textContent.includes(text),
  )
  await act(async () => {
    if (button === undefined) {
      throw new Error('Missing matching button')
    }

    button.click()
  })
}

export async function setInputValue(
  input: HTMLInputElement | undefined,
  value: string,
): Promise<void> {
  if (input === undefined) {
    throw new Error('Missing input')
  }

  const descriptor = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )

  if (descriptor === undefined) {
    throw new Error('Missing input value descriptor')
  }

  const setter: ((value: string) => void) | undefined = descriptor.set
  await act(async () => {
    if (setter === undefined) {
      throw new Error('Missing input setter')
    }

    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

export async function chooseMuiSelectOption(
  combobox: Element | null | undefined,
  optionText: string,
): Promise<void> {
  await act(async () => {
    if (combobox === undefined || combobox === null) {
      throw new Error('Missing combobox')
    }

    combobox.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  })
  const option = [
    ...document.querySelectorAll<HTMLElement>('[role="option"]'),
  ].find((item) => item.textContent.includes(optionText))
  await act(async () => {
    if (option === undefined) {
      throw new Error('Missing select option')
    }

    option.click()
  })
}
