import { restrictIdentifier } from './restrict-identifier.mts'

const RESTRICTION = restrictIdentifier(
  'setTimeout',
  'Use a completion event or explicitly model the waiting state instead of setTimeout.',
)

export default RESTRICTION
