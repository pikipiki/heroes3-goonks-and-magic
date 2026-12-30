import { required } from '../src/browser/required-value.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { verifyAdventureAdmissionBinding } from '../scripts/era-bridge/objects/activate-adventure-port.mjs'
test('Production XP admission binds contract and migration to actual retained bytes', () => {
  const root = fs.mkdtempSync(
      path.join(os.tmpdir(), 'goonk-admission-binding-'),
    ),
    entry: { contracts?: string; migration: string } = {
      contracts: 'contracts.json',
      migration: 'migration.json',
    },
    validation: Record<string, string> = {}
  try {
    for (const [field, key] of [
      ['contracts', 'contractsSha256'],
      ['migration', 'migrationSha256'],
    ] satisfies [keyof typeof entry, string][]) {
      const bytes = Buffer.from(JSON.stringify({ fixture: true, scope: field }))
      fs.writeFileSync(
        path.join(root, required(entry[field], 'admission fixture path')),
        bytes,
      )
      validation[key] = crypto.createHash('sha256').update(bytes).digest('hex')
    }
    verifyAdventureAdmissionBinding({ entry, validation, proofRoot: root })
    fs.appendFileSync(root + '/migration.json', ' ')
    assert.throws(
      () =>
        verifyAdventureAdmissionBinding({ entry, validation, proofRoot: root }),
      /migration bytes changed/,
    )
    delete entry.contracts
    assert.throws(
      () =>
        verifyAdventureAdmissionBinding({ entry, validation, proofRoot: root }),
      /contracts file required/,
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
