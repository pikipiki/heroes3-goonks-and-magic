import { restrictIdentifier } from './restrict-identifier.mts'

const RESTRICTION = restrictIdentifier(
  'useEffect',
  'Use event handlers, derived state, or an external store instead of useEffect.',
)

export default RESTRICTION
