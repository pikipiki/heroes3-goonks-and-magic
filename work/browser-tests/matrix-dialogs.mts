import { z } from 'zod'

const CHOICE = z.object({
  label: z.string(),
  selectable: z.boolean(),
  selected: z.boolean(),
  familyId: z.number().exactOptional(),
  familyName: z.string().exactOptional(),
})
const DIALOG = z.object({ queryId: z.number() })
const STATES = {
  campaign: z.object({ dialogPresentation: DIALOG }),
  progression: z.object({
    mode: z.string(),
    windowToken: z.number(),
    dialogPresentation: DIALOG.extend({
      progression: z.string(),
      title: z.string(),
      choices: z.array(CHOICE),
      lines: z.array(z.string()),
    }),
  }),
}

function matchesDialog<Kind extends keyof typeof STATES>(
  input: unknown,
  kind: Kind,
): input is z.output<(typeof STATES)[Kind]> {
  return STATES[kind].safeParse(input).success
}

export function requireDialog<Kind extends keyof typeof STATES>(
  input: unknown,
  kind: Kind,
): z.output<(typeof STATES)[Kind]> {
  if (!matchesDialog(input, kind)) {
    throw new TypeError('Invalid matrix dialog for ' + kind)
  }

  return input
}
