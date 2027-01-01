import { z } from 'zod'

const FOCUS = z.array(
  z.strictObject({
    region: z.enum(['navigation', 'calendar', 'top bar', 'screen']),
    name: z.string(),
    reach: z.enum([
      'measuring',
      'removed',
      'scrolled away',
      'clear',
      'covered',
    ]),
  }),
)
const COMMANDS = z.array(z.tuple([z.number()]).rest(z.number()))
const ENTRIES = {
  'Focus trail': FOCUS,
  'Sent commands': COMMANDS,
}

function matchesEntries<Label extends keyof typeof ENTRIES>(
  input: unknown,
  label: Label,
): input is z.output<(typeof ENTRIES)[Label]> {
  return ENTRIES[label].safeParse(input).success
}

export function requireShellEntries<Label extends keyof typeof ENTRIES>(
  input: unknown,
  label: Label,
): z.output<(typeof ENTRIES)[Label]> {
  if (!matchesEntries(input, label)) {
    throw new Error('Invalid shell output for ' + label)
  }

  return input
}
