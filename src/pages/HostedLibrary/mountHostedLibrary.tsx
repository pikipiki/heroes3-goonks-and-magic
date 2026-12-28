import { HostedLibraryEmpty } from '../../components/online/HostedLibraryEmpty/HostedLibraryEmpty'
import { HostedLibraryTitle } from '../../components/online/HostedLibraryTitle/HostedLibraryTitle'
import { Box } from '../../components/material/components.mjs'
import { renderScreen } from '../../providers/material/runtime.mjs'

export function showHostedLibraryStructure(host: Element, title: string): void {
  renderScreen(
    host,
    <>
      <HostedLibraryTitle label={title} />
      <Box className="hosted-game-list" />
    </>,
  )
}

export function showHostedLibraryEmpty(host: Element, message: string): void {
  renderScreen(host, <HostedLibraryEmpty message={message} />)
}
