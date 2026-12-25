import { StorageAdvice } from '../../../components/menu/StorageAdvice/StorageAdvice'
import { useTranslation } from '../../../hooks/useTranslation'
import type { ReactNode } from 'react'

const DEVICES = [
  { device: 'iPhone / iPad · Safari', steps: 'storageHelp.iphone' },
  { device: 'Android · Chrome', steps: 'storageHelp.android' },
  { device: 'PC · Chrome / Edge', steps: 'storageHelp.windows' },
  { device: 'Mac · Safari', steps: 'storageHelp.mac' },
] satisfies readonly {
  readonly device: string
  readonly steps: `storageHelp.${string}`
}[]

const APPLE_HELP = 'https://support.apple.com/en-gb/105082'
const CHROME_HELP = 'https://support.google.com/chrome/answer/95647?hl=fr'

export function StorageHelpContainer(): ReactNode {
  const translate = useTranslation()

  return (
    <StorageAdvice
      devices={DEVICES.map(({ device, steps }) => ({
        device,
        steps: translate(steps),
      }))}
      notes={[translate('storageHelp.saves'), translate('storageHelp.sites')]}
      links={[
        { label: translate('storageHelp.appleLink'), address: APPLE_HELP },
        { label: translate('storageHelp.chromeLink'), address: CHROME_HELP },
      ]}
    />
  )
}
