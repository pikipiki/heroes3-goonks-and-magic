import type { MobileMountState } from './mobile-mount-state.types.mjs'

export function createMobileMountState(): MobileMountState {
  const state: MobileMountState = {
    engine: { mode: 'menu' },
    zoom: 1,
    focus: null,
    selectedPoint: null,
    battleMove: false,
    battleCamera: null,
    battleSession: false,
    townWhole: false,
    townPortraitEnabled: true,
    detailReturn: '',
  }

  return state
}
