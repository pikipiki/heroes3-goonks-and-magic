const FILLED = 'filled'
const OUTLINED = 'outlined'
export function battleInitiativeChip(active) {
  return active ? FILLED : OUTLINED
}
