import { renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useScenarioPreviews } from './ScenarioPreviewProvider'

it('refuses a scenario list without its pictures', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)

  expect(() => renderHook(useScenarioPreviews)).toThrow(
    'ScenarioPreviewProvider is missing',
  )
})
