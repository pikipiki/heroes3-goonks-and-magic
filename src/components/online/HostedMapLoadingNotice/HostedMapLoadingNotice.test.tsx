import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HostedMapLoadingNotice } from './HostedMapLoadingNotice'

it('marks the notice while loading', () => {
  render(
    <HostedMapLoadingNotice message="Chargement des autres cartes…" loading />,
  )

  const status = screen.getByRole('status')

  expect(status).toHaveTextContent('Chargement des autres cartes…')
  expect(status).toHaveClass('hosted-match-loading')
  expect(status).toHaveAttribute('data-picker-loading')
})

it('announces the failure without loading class', () => {
  render(
    <HostedMapLoadingNotice
      message="Certaines cartes n’ont pas pu être chargées."
      loading={false}
    />,
  )

  const status = screen.getByRole('status')

  expect(status).toHaveTextContent(
    'Certaines cartes n’ont pas pu être chargées.',
  )
  expect(status).not.toHaveClass('hosted-match-loading')
  expect(status).toHaveAttribute('data-picker-loading')
})
