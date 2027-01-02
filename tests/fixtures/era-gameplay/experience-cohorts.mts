import crypto from 'node:crypto'
import files from 'node:fs'
import path from 'node:path'
import { readEraArchive } from '../../../scripts/era-bridge/resources.mjs'
import { parseCreatureExperience } from '../../../src/scripts/era-bridge/creatures/experience-table.mts'
import { simulateSourceXpCache14 } from './experience-cache.mts'
import type { ExperienceRow } from './experience-cache.types.mts'
import type {
  Bonus,
  Cohort,
  Compilation,
  DwellingBonus,
  Specification,
} from './experience-cohorts.types.mts'

const BANK_XP_SPECS: Specification[] = [
  [272, 'p', 21],
  [281, 'p', 21],
  [281, 'a', 22],
  [289, 'a', 21],
  [290, 'a', 16],
  [330, 'K', 13],
]
const DWELLING_XP_SPECS: Specification[] = [
  [274, 'a', 60],
  [276, 'p', 45],
  [277, 'p', 16],
  [282, 'a', 60],
  [284, 'p', 45],
  [285, 'a', 74],
  [288, 'a', 16],
  [288, 'p', 68],
  [292, 'a', 17],
  [306, 'p', 52],
  [312, 'a', 70],
  [312, 'a', 74],
  [313, 'p', 14],
  [314, 'p', 14],
  [360, 'a', 42],
  [362, 'p', 25],
  [362, 'a', 25],
]
const ARCHIVE_SHA256 =
  '452c833214b4c6df2a5e430bf4dd526ccd71792ede166ac2d77646516322731c'

export function digest(value: unknown): string {
  const direct = typeof value === 'string' || Buffer.isBuffer(value)
  return crypto
    .createHash('sha256')
    .update(direct ? value : JSON.stringify(value))
    .digest('hex')
}

function sourceExperience(root: string): ExperienceRow[] {
  const bytes = files.readFileSync(path.join(root, 'Data/AmeCre.pac'))
  if (digest(bytes) !== ARCHIVE_SHA256) {
    throw Error('Pinned TUM archive required')
  }
  const archive = readEraArchive(bytes)
  return parseCreatureExperience(
    archive.extract('crexpbon.txt').toString('latin1'),
  )
}

function bonus(
  root: string,
  rows: ExperienceRow[],
  [sourceId, code, spell]: Specification,
  kind: 'Bank' | 'Dwelling',
): Bonus {
  const own = rows.filter((record) => record.creature === sourceId)
  const matches = own.filter(
    (record) => record.code === code && record.modifier === '#' + spell,
  )
  const [record] = matches
  if (matches.length !== 1 || !record) {
    throw Error(
      kind === 'Bank'
        ? 'Unique bank XP source row required'
        : 'Unique dwelling XP row required',
    )
  }
  const config = files.readFileSync(
    path.join(root, 'Data/Creatures/' + sourceId + '.cfg'),
    'utf8',
  )
  const level = Number(config.match(/^Level=(\d+)/m)?.[1])
  if (kind === 'Bank' && !Number.isInteger(level)) {
    throw Error('Source level required')
  }
  const cache = simulateSourceXpCache14(rows, {
    sourceId,
    zeroBasedLevel: level,
  })
  const sourceLine = record.line
  const cacheSlot = cache.table.findIndex(
    (entry) => entry?.sourceLine === sourceLine && entry.sourceId === sourceId,
  )
  if (cacheSlot < 0) {
    throw Error(
      kind === 'Bank'
        ? 'Bank XP row lost from original cache'
        : 'Dwelling XP row absent original cache',
    )
  }
  const nativeId = 'tum-era:eraCreature' + sourceId
  const sourceOrdinal = own.indexOf(record)
  const chances = record.values
  return {
    sourceId,
    nativeId,
    sourceLine,
    sourceOrdinal,
    cacheSlot,
    code,
    spell,
    chances,
  }
}

function compilation<Row extends Bonus>(
  contract: string,
  rows: Row[],
): Compilation<Row> {
  const cohortSha256 = digest(rows)
  return {
    schemaVersion: 1,
    contract,
    archiveSha256: ARCHIVE_SHA256,
    cohortSha256,
    rows,
  }
}

export function compileBankXpRows(root: string): Compilation<Bonus> {
  const source = sourceExperience(root)
  const rows = BANK_XP_SPECS.map((spec) => bonus(root, source, spec, 'Bank'))
  return compilation('source-bank-xp6-v1', rows)
}

export function compileDwellingXpRows(
  root: string,
): Compilation<DwellingBonus> {
  const source = sourceExperience(root)
  const rows = DWELLING_XP_SPECS.map((spec) => ({
    ...bonus(root, source, spec, 'Dwelling'),
    existingSourceOwner: false,
  }))
  return compilation('source-dwelling-xp17-v1', rows)
}

function provenance(record: Bonus, owner: boolean): string {
  const position = [
    record.sourceLine,
    record.sourceOrdinal,
    record.cacheSlot,
  ].join(',')
  return ` {${record.sourceId},"${record.nativeId}",${position},'${record.code}',${record.spell},{{${record.chances.join(',')}}},${owner}},`
}

function header(
  kind: string,
  size: number,
  checksum: string,
  entries: string[],
): string {
  return `#pragma once
#include "EraOrderedExperienceRule.h"
namespace era_bridge {
inline constexpr std::string_view source${kind}XpCohort="${checksum}";
inline constexpr std::array<SourceXpProvenance,${size}> source${kind}XpRows{{
${entries.join('\n')}
}};
}
`
}

export function bankXpHeader(cohort: Cohort<Bonus>): string {
  const entries = cohort.rows.map((record) => provenance(record, false))
  return header('Bank', BANK_XP_SPECS.length, cohort.cohortSha256, entries)
}

export function dwellingXpHeader(cohort: Cohort<DwellingBonus>): string {
  const entries = cohort.rows.map((record) =>
    provenance(record, record.existingSourceOwner),
  )
  return header(
    'Dwelling',
    DWELLING_XP_SPECS.length,
    cohort.cohortSha256,
    entries,
  )
}
