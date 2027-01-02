import { execFileSync } from 'node:child_process'
import { required } from '../../src/browser/required-value.mts'

const PROOF = required(process.argv.at(-1), 'proof folder')
execFileSync('bash', ['tests/quality/measure-henchmen.sh', PROOF], {
  stdio: 'inherit',
})
