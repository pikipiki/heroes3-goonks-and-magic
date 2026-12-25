import type { LobbyServices } from '../../../browser/lobby-setup.types.mjs'

export type LobbyContainerProps = Omit<LobbyServices, 'previews' | 'send'>
