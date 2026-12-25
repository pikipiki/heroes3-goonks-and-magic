import type { LobbyServices } from '../../../browser/lobby-setup.mjs'

export type LobbyContainerProps = Omit<LobbyServices, 'previews' | 'send'>
