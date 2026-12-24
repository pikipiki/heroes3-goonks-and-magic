import { Component } from 'react'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import { mountScreen } from '../../../tests/quality/screen-fixture.mjs'
import { useGameState } from '../../hooks/useGameState'

class Boundary extends Component<{ readonly children: ReactNode }> {
  override state = { message: '' }

  static getDerivedStateFromError({ message }: Error) {
    return { message }
  }

  override render() {
    return this.state.message || this.props.children
  }
}

const Orphan = () => <>{useGameState().campaigns?.length}</>

it('refuses a screen without its services', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const host = mountScreen(
    <Boundary>
      <Orphan />
    </Boundary>,
  )
  expect(host.textContent).toBe('ScreenServicesProvider is missing')
})
