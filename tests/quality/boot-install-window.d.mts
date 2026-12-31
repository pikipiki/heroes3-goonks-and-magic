import type { FixtureWrite } from './boot-install-fixture.types.mts'

declare global {
  interface Window {
    fixtureWrites: FixtureWrite[]
  }
}
