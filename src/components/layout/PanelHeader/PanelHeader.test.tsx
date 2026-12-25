import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { PanelHeader } from './PanelHeader'

it('names the panel and closes it', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()

  render(
    <PanelHeader
      title="Hill Fort"
      titleId="panel-title"
      closeLabel="Close"
      onClose={onClose}
    />,
  )

  expect(screen.getByRole('heading', { name: 'Hill Fort' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(onClose).toHaveBeenCalledOnce()
})
