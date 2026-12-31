import { restrictIdentifier } from './restrict-identifier.mts'

export default restrictIdentifier(
  'useEffect',
  'Use event handlers, derived state, or an external store instead of useEffect.',
)
