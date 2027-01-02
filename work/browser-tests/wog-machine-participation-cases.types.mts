import type { ViewportSize } from 'playwright-core'
import type { FleetFrame, FleetScenario } from './wog-machine-cases.types.mts'

export type ToggleMachine = (artifact: number, active: boolean) => Promise<void>
export type MachineScreen = [string, ViewportSize]
export type MachineSetup = Parameters<FleetScenario['boot']>[0]

interface MachineHero {
  warMachines: readonly { artifact: number; active: boolean }[]
}

export interface MachineFrame extends Pick<FleetFrame, 'mode' | 'battleUnits'> {
  heroWindow?: MachineHero
}

interface ReserveReport {
  savedReserve: string[]
  fieldUnits: string[]
}

export interface MachineScenario extends Pick<
  FleetScenario,
  'page' | 'command'
> {
  boot(options: MachineSetup | { save: number[] }): Promise<unknown>
  sheet(): Promise<MachineHero>
  state(): Promise<MachineFrame>
  approachEnemy(): Promise<void>
  save(): Promise<number[]>
  wait(predicate: () => unknown): Promise<unknown>
  wait(
    predicate: (desired: [number, boolean]) => unknown,
    previous: [number, boolean],
  ): Promise<unknown>
  report: { scenarios: ReserveReport[] }
}
