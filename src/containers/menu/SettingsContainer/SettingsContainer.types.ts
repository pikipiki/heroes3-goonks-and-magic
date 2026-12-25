import type { MenuPageContainerProps } from '../MenuPageContainer/MenuPageContainer.types'

export type SettingsContainerProps = Pick<
  MenuPageContainerProps,
  'actions' | 'pictures' | 'screen'
>
