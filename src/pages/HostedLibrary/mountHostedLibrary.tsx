import { HostedLibraryEmpty } from '../../components/online/HostedLibraryEmpty/HostedLibraryEmpty'
import { HostedLibraryTitle } from '../../components/online/HostedLibraryTitle/HostedLibraryTitle'
import { Box } from '../../ui/components.mjs'
import { renderScreen } from '../../ui/runtime.mjs'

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
