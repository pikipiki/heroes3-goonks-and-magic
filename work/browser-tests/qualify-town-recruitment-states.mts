const common = {
  turn: true,
  day: 8,
  sessionState: 6,
  townName: 'Castle',
  townFaction: 'core:castle',
  resources: [10, 0, 0, 0, 0, 0, 600, 0],
  armies: [],
}
const pikeman = {
  id: 0,
  key: '',
  icon: '',
  name: 'Pikeman',
  level: 0,
  rank: 0,
  built: true,
  count: 8,
  attack: 4,
  defense: 5,
  damageMin: 1,
  damageMax: 3,
  health: 10,
  speed: 4,
  cost: [0, 0, 0, 0, 0, 0, 60, 0],
}
const archer = {
  ...pikeman,
  id: 2,
  name: 'Archer',
  level: 1,
  count: 7,
  cost: [1, 0, 0, 0, 0, 0, 75, 0],
}
export const classicFort = {
  ...common,
  mode: 'dialog',
  dialogKind: 'fort',
  rect: { x: 0, y: 0, w: 800, h: 600 },
  fortAreas: [
    { x: 20, y: 30, w: 386, h: 126 },
    { x: 20, y: 160, w: 386, h: 126 },
  ],
}
export const familyHall = {
  ...common,
  mode: 'fort',
  buildings: [],
  fortRows: [],
  fortFamilies: [
    { level: 0, count: 8, label: 'Castle infantry', variants: [pikeman] },
    { level: 1, count: 7, label: 'Castle bowmen', variants: [archer] },
  ],
  previewUnits: [],
}
export function recruitState(amount: unknown) {
  return {
    ...common,
    mode: 'recruit',
    recruitUnit: archer,
    recruitAmount: amount,
    recruitMaximum: 7,
    previewUnits: [archer],
    recruitTitle: 'Archer',
  }
}
