import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { StorageAdvice } from './StorageAdvice'

const APPLE = 'https://support.apple.com/en-us/105082'
const CHROME = 'https://support.google.com/chrome/answer/2392709'

it('explains each device and links the official help', () => {
  render(
    <StorageAdvice
      devices={[{ device: 'Mac · Safari', steps: 'Open the settings.' }]}
      notes={['The saves are erased too.']}
      links={[
        { label: 'Apple help', address: APPLE },
        { label: 'Chrome help', address: CHROME },
      ]}
    />,
  )

  expect(screen.getByText('Mac · Safari')).toBeVisible()
  expect(screen.getByText('The saves are erased too.')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Apple help' })).toHaveAttribute(
    'href',
    APPLE,
  )
  expect(screen.getByRole('link', { name: 'Chrome help' })).toHaveAttribute(
    'rel',
    'noopener',
  )
})
