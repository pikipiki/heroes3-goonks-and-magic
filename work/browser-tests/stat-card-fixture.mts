import { z } from 'zod'

const CARD_STATE = z.looseObject({
  mode: z.string(),
  recruitUnit: z.looseObject({ count: z.number().optional() }).nullish(),
})

function isCardState(input: unknown): input is z.output<typeof CARD_STATE> {
  return CARD_STATE.safeParse(input).success
}

export function requireFixture(
  input: unknown,
  label: 'stat card',
): z.output<typeof CARD_STATE> {
  if (!isCardState(input)) {
    throw new Error('Invalid ' + label)
  }

  return input
}
