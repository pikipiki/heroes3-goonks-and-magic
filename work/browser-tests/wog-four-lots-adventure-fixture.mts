import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const generator = fileURLToPath(
  new URL('./wog-four-lots-adventure-fixture.py', import.meta.url),
)

export function adventureFixture(language: string, variant = 'classic') {
  return execFileSync('python3', [generator, language, variant])
}
