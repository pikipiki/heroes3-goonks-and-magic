import {
  mapMistOf,
  mapTiltOf,
  mapWavesOf,
  mapWeatherOf,
  saveMapView,
} from '../../../browser/map-view-preferences.mjs'
import { MenuSelect } from '../../../components/menu/MenuSelect/MenuSelect'
import { useMapView } from '../../../hooks/useMapView'
import { useTranslation } from '../../../hooks/useTranslation'
import type { ReactNode } from 'react'

export function MapViewSettingsContainer(): ReactNode {
  const translate = useTranslation()
  const view = useMapView()

  function changeMist(value: string): void {
    saveMapView({ ...view, mist: mapMistOf(value) })
  }

  function changeTilt(value: string): void {
    saveMapView({ ...view, tilt: mapTiltOf(value) })
  }

  function changeWaves(value: string): void {
    saveMapView({ ...view, waves: mapWavesOf(value) })
  }

  function changeWeather(value: string): void {
    saveMapView({ ...view, weather: mapWeatherOf(value) })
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
        value={view.mist}
        onChange={changeMist}
      />
      <MenuSelect
        label={translate('mapView.tilt')}
        choices={[
          { value: 'low', label: translate('mapView.low') },
          { value: 'middle', label: translate('mapView.middle') },
          { value: 'high', label: translate('mapView.high') },
        ]}
        value={view.tilt}
        onChange={changeTilt}
      />
      <MenuSelect
        label={translate('mapView.waves')}
        choices={[
          { value: 'calm', label: translate('mapView.calm') },
          { value: 'gentle', label: translate('mapView.gentle') },
          { value: 'strong', label: translate('mapView.strong') },
        ]}
        value={view.waves}
        onChange={changeWaves}
      />
      <MenuSelect
        label={translate('mapView.weather')}
        choices={[
          { value: 'off', label: translate('mapView.weatherOff') },
          { value: 'light', label: translate('mapView.weatherLight') },
          { value: 'strong', label: translate('mapView.weatherStrong') },
        ]}
        value={view.weather}
        onChange={changeWeather}
      />
    </>
  )
}
