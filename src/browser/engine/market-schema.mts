import {
  array,
  boolean,
  exactOptional,
  nullable,
  number,
  object,
  string,
  tuple,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const resourceTypeSchema = object({
  id: number(),
  key: string(),
  scope: string(),
  name: string(),
  icon: exactOptional(string()),
})

const marketQuoteSchema = tuple([number(), number(), number(), number()])

const loanSchema = object({ resource: number(), balance: number() })

const loanOfferSchema = object({ resource: number(), limit: number() })

const loanBankSchema = object({
  loan: nullable(loanSchema),
  offers: array(loanOfferSchema),
})

export const marketSchema = object({
  turn: boolean(),
  resources: array(number()),
  resourceTypes: array(resourceTypeSchema),
  marketQuotes: array(marketQuoteSchema),
  loanBank: exactOptional(loanBankSchema),
})

export type LoanBankState = Infer<typeof loanBankSchema>
export type MarketState = Infer<typeof marketSchema>
