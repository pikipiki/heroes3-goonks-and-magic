import { z } from 'zod'

const BUILDING = z.looseObject({
  building: z.number(),
  enabled: z.boolean(),
  evacuationGold: z.number(),
  fightEnabled: z.boolean(),
  gold: z.number(),
  minimumArmyHealth: z.number(),
  minimumExperience: z.number(),
  name: z.string(),
  occupants: z.number(),
  reason: z.string(),
  salvage: z.array(z.number()).nullable(),
})

const OFFER = z.looseObject({
  cost: z.array(z.number()),
  count: z.number(),
  enabled: z.boolean(),
})

const BUILDER = z.looseObject({
  available: z.boolean(),
  buildings: z.array(BUILDING),
  canAct: z.boolean(),
  hero: z.number(),
  town: z.number(),
  remaining: z.number(),
  movementCost: z.number(),
  ruined: z.boolean(),
  rebuildReady: z.boolean(),
  rebuildReason: z.string(),
  rebuildReadyDay: z.number(),
  rebuildGold: z.number(),
  rebuildMinimumExperience: z.number(),
  rebuildMinimumArmyHealth: z.number(),
  goonkFaction: z.number(),
  ghosts: z.number(),
  ghostArmySpace: z.exactOptional(z.boolean()),
  ghostRecruitment: z.exactOptional(z.array(OFFER)),
})

const TOWN = z.looseObject({
  mode: z.string(),
  day: z.number(),
  townName: z.string(),
  townFaction: z.string(),
  resources: z.array(z.number()),
  resourceTypes: z.array(z.looseObject({ key: z.string(), name: z.string() })),
  caveBuilder: BUILDER,
})

const FIXTURES = {
  turn: z.looseObject({ action: z.number() }),
  demolition: z.looseObject({ before: TOWN, demolished: TOWN }),
  command: z.array(z.number()),
  bonus: z.tuple([z.number(), z.number()]).rest(z.number()),
  candidate: z.looseObject({ opcode: z.number(), index: z.number() }),
}

function matchesFixture<Name extends keyof typeof FIXTURES>(
  input: unknown,
  name: Name,
): input is z.output<(typeof FIXTURES)[Name]> {
  return FIXTURES[name].safeParse(input).success
}

export function requireFixture<Name extends keyof typeof FIXTURES>(
  input: unknown,
  name: Name,
): z.output<(typeof FIXTURES)[Name]> {
  if (!matchesFixture(input, name)) {
    throw new Error('Invalid town fixture: ' + name)
  }

  return input
}
