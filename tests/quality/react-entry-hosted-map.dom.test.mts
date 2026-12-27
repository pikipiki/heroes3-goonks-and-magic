import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  disposeMaterialRoot,
  showHostedMapLoadingNotice,
  showHostedMapRow,
} from '../../src/main.tsx'

const mapHost = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(mapHost)
})

afterEach(() => {
  disposeMaterialRoot(mapHost, false)
})

it('mounts the hosted map name and metadata through the shared entry point', () => {
  showHostedMapRow(mapHost, {
    mapName: 'Dragon Pass',
    metadataLabel: '2 players',
    selected: true,
  })

  expect(screen.getByText('Dragon Pass')).toBeVisible()
  expect(screen.getByText('2 players')).toBeVisible()
})

it('mounts the map-loading status through the shared entry point', () => {
  showHostedMapLoadingNotice(mapHost, {
    message: 'Loading maps',
    loading: true,
  })

  expect(screen.getByRole('status')).toHaveTextContent('Loading maps')
})
