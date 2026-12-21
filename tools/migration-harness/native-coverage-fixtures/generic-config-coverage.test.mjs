import { deepEqual, equal } from 'node:assert/strict'
import { test } from 'node:test'
import { format, resolveConfig } from 'prettier'
import { fileURLToPath } from 'node:url'
import config from './prettier.config.mjs'

test('generic Prettier contract is discoverable and applied by the real formatter', async () => {
  deepEqual(config, { semi: false, singleQuote: true, trailingComma: 'all', printWidth: 80 })
  deepEqual(await resolveConfig(fileURLToPath(new URL('./sample.ts', import.meta.url))), config)
  equal(await format('const x = "a";\n', {...config, parser:'typescript'}), "const x = 'a'\n")
})
