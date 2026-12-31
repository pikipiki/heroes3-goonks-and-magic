import {
  mapMistOf,
  mapTiltOf,
  saveMapView,
} from '../../../browser/map-view-preferences.mjs'
import { MenuSelect } from '../../../components/menu/MenuSelect/MenuSelect'
import { useMapView } from '../../../hooks/useMapView'
import { useTranslation } from '../../../hooks/useTranslation'
import type { ReactNode } from 'react'

export function MapViewSettingsContainer(): ReactNode {
  const translate = useTranslation()
  const { mist, tilt } = useMapView()

  function changeMist(value: string): void {
    saveMapView({ mist: mapMistOf(value), tilt })
  }

  function changeTilt(value: string): void {
    saveMapView({ mist, tilt: mapTiltOf(value) })
  }

  return (
    <>
      <MenuSelect
        label={translate('mapView.fog')}
        choices={[
          { value: 'clouds', label: translate('mapView.clouds') },
          { value: 'black', label: translate('mapView.black') },
          { value: 'starfield', label: translate('mapView.starfield') },
        ]}
        value={mist}
        onChange={changeMist}
      />
      <MenuSelect
        label={translate('mapView.tilt')}
        choices={[
          { value: 'low', label: translate('mapView.low') },
          { value: 'middle', label: translate('mapView.middle') },
          { value: 'high', label: translate('mapView.high') },
        ]}
        value={tilt}
        onChange={changeTilt}
      />
    </>
  )
}
