import { expect, it } from 'vitest'
import {
  inventoryArtifacts,
  renderCompatibilityReport,
} from '../../scripts/era-bridge/compatibility/build.mjs'

import type {
  CompatibilityReport,
  CompatibilitySummary,
} from './scripts-era-bridge-compatibility-build.test.types.mts'

function makeSummary(
  overrides: Partial<CompatibilitySummary> = {},
): CompatibilitySummary {
  return {
    sourceScripts: 2,
    triggerDeclarations: 3,
    postTriggerDeclarations: 1,
    initializationSections: 1,
    eventStatuses: { partial: 1 },
    sourceReplacers: 102,
    acceptedOfflineReplacers: 102,
    sourceCreatures: 200,
    creatureConfigs: 100,
    creaturePropertyRules: 400,
    resolvedCreatureConfigs: 90,
    globalConfigs: 5,
    globalConfigRules: 20,
    sourcePlugins: 3,
    experienceRules: 50,
    xpStatuses: { 'validated-source-contract': 12 },
    artifacts: 110,
    activeArtifacts: 40,
    artifactPropertyRules: 300,
    banks: 10,
    registeredBanks: 9,
    dwellings: 8,
    registeredDwellings: 8,
    ...overrides,
  }
}

function makeReport(
  overrides: Partial<CompatibilityReport> = {},
): CompatibilityReport {
  return {
    reference: {
      tumMetadata: { mod_version: '3.5' },
      wogPortVersion: '0.4.167',
      release: '0.4.313',
    },
    summary: makeSummary(),
    nativeMechanisms: [
      {
        id: 'adventure-port167',
        name: 'Lot 167 | Pipe',
        status: 'validated',
        scope: 'Scope\nLine',
        evidence: [{ file: 'outputs/proof.json' }],
      },
    ],
    banks: [{ sourceId: 99, name: 'Missing|Bank', nativeDefinitions: [] }],
    backlog: [
      {
        priority: 1,
        title: 'Finish parity',
        scope: 'Cover remaining events',
        acceptance: 'All tests green',
      },
    ],
    events: [
      {
        id: 'ev1',
        source: {
          file: 'a.erm',
          line: 1,
          endLine: 4,
          trigger: '!?FU(X);',
          codeSha256: 'abc',
        },
        status: 'partial',
        bindings: [
          {
            scope: 'scope "quoted"',
            implementation: [{ file: 'impl.cpp' }],
            evidence: [{ file: 'ev.json' }],
          },
        ],
      },
    ],
    scripts: [
      {
        file: 'a.erm',
        triggers: 1,
        postTriggers: 0,
        statusCounts: {
          partial: 1,
          'offline-adapter-only': 1,
          unassessed: 2,
        },
      },
      {
        file: 'b.erm',
        triggers: 0,
        postTriggers: 0,
        statusCounts: {},
      },
    ],
    ...overrides,
  }
}

it('renders compatibility markdown and inventory artifacts with and without adventure port', () => {
  const withAdventure = makeReport()
  const artifacts = inventoryArtifacts(withAdventure)

  expect(artifacts.has('outputs/era-compatibility/inventory.json')).toBe(true)
  expect(artifacts.get('outputs/era-compatibility/events.csv')).toContain(
    'scope ""quoted""',
  )

  const doc = artifacts.get('docs/era-compatibility.md')

  expect(doc).toContain('admission native du lot167 vérifiée')
  expect(doc).toContain('Missing\\|Bank')
  expect(doc).toContain('Scope Line')

  const withoutAdventure = renderCompatibilityReport(
    makeReport({
      summary: {
        ...withAdventure.summary,
        eventStatuses: {},
        xpStatuses: {},
      },
      nativeMechanisms: [],
      banks: [{ sourceId: 1, name: 'Registered', nativeDefinitions: ['def1'] }],
    }),
  )

  expect(withoutAdventure).toContain('hors moteur')
  expect(withoutAdventure).toContain(
    'Toutes les banques de ce catalogue ont une définition enregistrée',
  )
})
