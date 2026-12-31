import fs from 'node:fs'
import path from 'node:path'
import { auditTum } from './audit.mjs'
import {
  compileRegenerationService,
  mergeRuntimePolicies,
} from './runtime-policy.mjs'
const [command, ...args] = process.argv.slice(2)
if (command === 'audit' && args.length === 2) {
  if (args[0] === undefined || args[1] === undefined) {
    throw new Error('Missing audit path')
  }

  const report = auditTum(path.resolve(args[0]))
  fs.mkdirSync(path.dirname(args[1]), { recursive: true })
  fs.writeFileSync(args[1], JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report.counts))
  if (!report.completeCompatibility) process.exitCode = 2
} else if (command === 'regeneration' && args.length === 3) {
  if (args[0] === undefined || args[1] === undefined) {
    throw new Error('Missing source or target')
  }

  if (args[2] === undefined) {
    throw new Error('Missing policy path')
  }

  const result = compileRegenerationService(fs.readFileSync(args[0], 'utf8'), {
    source: args[0],
    target: args[1],
  })
  const previous: unknown = fs.existsSync(args[2])
    ? JSON.parse(fs.readFileSync(args[2], 'utf8'))
    : { schemaVersion: 1, creatures: {} }
  const policy = mergeRuntimePolicies([previous, result.policy])
  fs.mkdirSync(path.dirname(args[2]), { recursive: true })
  const temporary = args[2] + '.tmp-' + process.pid
  try {
    fs.writeFileSync(temporary, JSON.stringify(policy, null, 2) + '\n', {
      flag: 'wx',
    })
    fs.renameSync(temporary, args[2])
  } finally {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary)
  }

  console.log(JSON.stringify(result.provenance, null, 2))
} else {
  console.error(
    'Usage: node scripts/era-bridge/cli.mts audit ERA_SOURCE REPORT.json\n       node scripts/era-bridge/cli.mts regeneration CREATURE.cfg MOD:CREATURE POLICY.json',
  )
  process.exitCode = 1
}
