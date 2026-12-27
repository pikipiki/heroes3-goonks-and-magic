import { ExchangeToolbar } from './ExchangeToolbar'

import type { Meta, StoryObj } from '@storybook/react-vite'

const EXCHANGE_TOOLBAR_META = {
  title: 'Components/Exchange/ExchangeToolbar',
  component: ExchangeToolbar,
} satisfies Meta<typeof ExchangeToolbar>

export default EXCHANGE_TOOLBAR_META

type ToolbarStory = StoryObj<typeof EXCHANGE_TOOLBAR_META>

export const Default: ToolbarStory = {
  args: {
    title: 'Bourse',
    close: {
      label: 'Fermer la bourse',
      disabled: false,
    },
  },
}
