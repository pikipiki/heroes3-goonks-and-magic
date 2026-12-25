import type { MenuPageContainerProps } from '../MenuPageContainer/MenuPageContainer.types'

export type StorageContainerProps = Pick<
  MenuPageContainerProps,
  'actions' | 'guardFocus' | 'hostname' | 'screen'
>
