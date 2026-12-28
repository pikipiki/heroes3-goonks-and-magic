const FILLED = 'filled'
const OUTLINED = 'outlined'

export function battleInitiativeChip(active: boolean): 'filled' | 'outlined' {
  return active ? FILLED : OUTLINED
}
