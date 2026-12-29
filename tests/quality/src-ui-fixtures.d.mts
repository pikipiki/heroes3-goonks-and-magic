import type { ReactNode } from 'react'

export function iconURL(key: string | number): string

export function unmountGameTheme(): Promise<void>

export function renderInGameTheme(
  element: ReactNode,
  language?: string,
): Promise<HTMLDivElement>

export function rerenderInGameTheme(
  element: ReactNode,
  language?: string,
): Promise<void>

export function clickButtonMatching(
  scope: ParentNode,
  text: string,
): Promise<void>

export function setInputValue(
  input: HTMLInputElement,
  value: string,
): Promise<void>

export function chooseMuiSelectOption(
  combobox: Element,
  optionText: string,
): Promise<void>
