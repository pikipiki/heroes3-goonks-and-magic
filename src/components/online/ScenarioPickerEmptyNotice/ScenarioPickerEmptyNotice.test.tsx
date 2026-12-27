import { readMessage } from '../../../i18n/messages'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ScenarioPickerEmptyNotice } from './ScenarioPickerEmptyNotice'

it('shows an HTML-looking message as text', () => {
  const caption = readMessage('common.close', 'en')
  const message = `<strong>${caption}</strong>`

  render(<ScenarioPickerEmptyNotice message={message} />)

  expect(screen.getByText(message)).toHaveClass('lobby-picker-empty')
  expect(screen.queryByRole('strong')).not.toBeInTheDocument()
})
