import { fileURLToPath } from 'node:url'
import { inspectConcealments } from './concealment-review.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const problems: string[] = inspectConcealments(root, process.env.QUALITY_BASE)
for (const problem of problems) process.stderr.write(`${problem}\n`)
if (problems.length) process.exitCode = 1
