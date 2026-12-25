import {
  array,
  boolean,
  exactOptional,
  number,
  object,
  string,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const mithrilOfferSchema = object({
  id: number(),
  name: string(),
  kind: number(),
  choice: number(),
  cost: number(),
  available: boolean(),
  active: boolean(),
  protection: boolean(),
  days: number(),
  x: number(),
  y: number(),
  dailyIncome: exactOptional(number()),
  incomePercent: exactOptional(number()),
  resource: exactOptional(string()),
  upgrade: exactOptional(string()),
  upgrades: exactOptional(array(string())),
  current: exactOptional(string()),
})

const mithrilInformationSchema = object({
  total: string(),
  title: exactOptional(string()),
  help: exactOptional(string()),
  prices: exactOptional(array(string())),
})

export const mithrilSchema = object({
  turn: exactOptional(boolean()),
  mithrilEnabled: exactOptional(boolean()),
  mithril: object({
    revision: number(),
    amount: number(),
    information: exactOptional(mithrilInformationSchema),
    offers: exactOptional(array(mithrilOfferSchema)),
  }),
})

export type MithrilOffer = Infer<typeof mithrilOfferSchema>
export type MithrilInformation = Infer<typeof mithrilInformationSchema>
export type MithrilState = Infer<typeof mithrilSchema>
