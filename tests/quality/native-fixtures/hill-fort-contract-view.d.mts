import type { createHillFort } from '../../../src/browser/hill-fort.mts'

export type HillFortContractView = typeof createHillFort

declare global {
  var hillFortContractView: HillFortContractView
}
