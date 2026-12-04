import {restrictIdentifier} from './restrict-identifier.mjs';

export default restrictIdentifier(
  'setTimeout',
  'Use a completion event or explicitly model the waiting state instead of setTimeout.',
);
