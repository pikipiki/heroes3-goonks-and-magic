import { expect, it } from 'vitest'
import config from './.storybook/main.mjs'

it('merges deduplication into the caller configuration without dropping its settings', () => {
  const original = {
    resolve: {
      dedupe: ['react', 'shared-fixture'],
      alias: { fixture: '/virtual/fixture' },
    },
    server: { port: 4321 },
  }
  const merged = config.viteFinal(original)

  expect(merged.resolve.dedupe).toEqual(
    expect.arrayContaining([
      'react',
      'react-dom',
      'shared-fixture',
      'storybook',
    ]),
  )
  expect(merged.resolve.alias).toMatchObject({ fixture: '/virtual/fixture' })
  expect(merged.server.port).toBe(4321)
  expect(original.resolve.dedupe).toEqual(['react', 'shared-fixture'])
  expect(config.framework).toBe('@storybook/react-vite')
})
