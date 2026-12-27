import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { disposeMaterialRoot, showAssetDownloads } from '../../src/main.tsx'

const list = document.createElement('ul')

beforeEach(() => {
  document.body.replaceChildren(list)
})

afterEach(() => {
  disposeMaterialRoot(list, false)
})

it('mounts each active file with its full accessible name', () => {
  showAssetDownloads(list, [
    {
      filename: 'map.lod',
      fullPath: 'data/map.lod',
      progressLabel: '52 %',
    },
  ])

  expect(screen.getByRole('listitem')).toHaveTextContent('map.lod')
  expect(screen.getByLabelText('data/map.lod')).toBeVisible()
  expect(screen.getByText('52 %')).toBeVisible()
})
