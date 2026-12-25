import { boolean, exactOptional, number, object, string } from './schema.mjs'
const machineStatsSchema = object({
  baseHealth: exactOptional(number()),
  healing: exactOptional(number()),
  damagePercent: exactOptional(number()),
  manaPerRound: exactOptional(number()),
})
const machineUpgradeSchema = object({
  level: number(),
  remaining: number(),
  qualified: boolean(),
  currentStats: exactOptional(machineStatsSchema),
  nextStats: exactOptional(machineStatsSchema),
})
const machineFleetSchema = object({
  cost: number(),
  stock: number(),
  owned: number(),
  canBuy: boolean(),
})
export const blacksmithSchema = object({
  unit: exactOptional(object({ name: exactOptional(string()) })),
  cost: exactOptional(number()),
  canBuy: exactOptional(boolean()),
  alreadyOwned: exactOptional(boolean()),
  upgrade: exactOptional(machineUpgradeSchema),
  fleet: exactOptional(machineFleetSchema),
  preview: exactOptional(
    object({ x: number(), y: number(), w: number(), h: number() }),
  ),
})
