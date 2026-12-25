import { renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useScreenServices } from './ScreenServicesProvider'

it('refuses a screen without its services', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)

  expect(() => renderHook(useScreenServices)).toThrow(
    'ScreenServicesProvider is missing',
  )
})
