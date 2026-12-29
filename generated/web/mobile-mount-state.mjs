export function createMobileMountState() {
  const state = {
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
