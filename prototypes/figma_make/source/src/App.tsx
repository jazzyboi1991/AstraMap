import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { demoTime, defaultLayers, objects, position, setNativeObserverLocation } from './astronomy'
import type { Category, Celestial, Layers, Weather } from './astronomy'
import Catalog, { Detail } from './Catalog'
import { Modal, TimeDock } from './components'
import Icon, { BrandMark } from './icons'
import type { IconName } from './icons'
import Home, { Tonight, WeatherDetails } from './Observation'
import Settings, { Calibration, LayerControls } from './Settings'
import type { Panel } from './Settings'
import Sky from './Sky'
import type { CameraPermission, SkyMode } from './Sky'
import { defaultView } from './SkyGraphic'
import type { CameraView, Correction, View } from './SkyGraphic'
import { fetchOpenMeteoWeather, weatherAt, weatherStatusFor } from './weather'
import type { WeatherConditions, WeatherReport } from './weather'
import { rankObservableTargets, recommendCelestial } from './recommendation'

type Tab = 'home' | 'sky' | 'catalog' | 'settings'
type Screen = { key: string; tab: Tab; object?: Celestial }
type LocationStatus = 'loading' | 'ready' | 'denied' | 'error'
type NativeMessage = { type: 'sensors'; az: number; alt: number; roll: number } | { type: 'cameraPermission'; granted: boolean } | { type: 'locationStatus'; status: LocationStatus } | { type: 'location'; latitude: number; longitude: number; accuracy: number | null }
type NativeWindow = Window & {
  ReactNativeWebView?: { postMessage: (message: string) => void }
  __ASTRAMAP_RECEIVE_NATIVE__?: (message: NativeMessage) => void
}
const nativeWindow = () => window as NativeWindow
const postNative = (message: Record<string, unknown>) => nativeWindow().ReactNativeWebView?.postMessage(JSON.stringify(message))
const tabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: '홈', icon: 'home' }, { id: 'sky', label: '하늘', icon: 'compass' },
  { id: 'catalog', label: '천체 도감', icon: 'book' }, { id: 'settings', label: '설정', icon: 'settings' },
]
const panelTitles: Record<Exclude<Panel, null>, string> = {
  calibration: '방향 보정', layers: '표시 항목', weather: '관측 날씨',
  about: 'AstraMap 정보', tonight: '오늘 밤', expected: '예상 위치',
}

export default function App() {
  const [stack, setStack] = useState<Screen[]>([{ key: 'home', tab: 'home' }])
  const route = stack[stack.length - 1]
  const historyId = useRef(0)
  const scroll = useRef<Record<string, number>>({})
  const location = 0
  const locationLabel = '현재 위치'
  const [deviceLocation, setDeviceLocation] = useState<{ latitude: number; longitude: number } | null>(null)
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('loading')
  const [cameraPermission, setCameraPermission] = useState<CameraPermission>('prompt')
  const [camera, setCamera] = useState<CameraView | null>(null)
  const [trail, setTrail] = useState(false)
  const [mode, setMode] = useState<SkyMode>('map')
  const [view, setView] = useState<View>(defaultView)
  const [followDevice, setFollowDevice] = useState(true)
  // The sky map should start without an object selected; otherwise it renders
  // a seemingly arbitrary trajectory as soon as the Sky tab is opened.
  const [selected, setSelected] = useState<Celestial | null>(null)
  const [homeOverride, setHomeOverride] = useState<Celestial | null>(null)
  const [offset, setOffset] = useState(0)
  const [weatherReport, setWeatherReport] = useState<WeatherReport | null>(null)
  const [weatherFetchState, setWeatherFetchState] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const [weatherRetry, setWeatherRetry] = useState(0)
  const [layers, setLayers] = useState<Layers>(defaultLayers)
  const [panel, setPanel] = useState<Panel>(null)
  const [correction, setCorrection] = useState<Correction>({ x: 0, y: 0 })
  const [toast, setToast] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('전체')
  const [favorites, setFavorites] = useState<string[]>([])
  const [notifications, setNotifications] = useState(false)

  useEffect(() => {
    const onNativeMessage = (event: Event) => {
      const message = (event as CustomEvent<NativeMessage>).detail
      if (message.type === 'sensors') {
        if (mode === 'ar') setCamera({ az: message.az, alt: message.alt, roll: message.roll })
        else if (followDevice) setView(current => ({ ...current, az: message.az, alt: Math.max(0, Math.min(85, message.alt)) }))
      }
      if (message.type === 'cameraPermission') setCameraPermission(message.granted ? 'granted' : 'denied')
      if (message.type === 'locationStatus') setLocationStatus(message.status)
      if (message.type === 'location') {
        setNativeObserverLocation({ latitude: message.latitude, longitude: message.longitude })
        setDeviceLocation({ latitude: message.latitude, longitude: message.longitude })
        setLocationStatus('ready')
      }
    }
    nativeWindow().__ASTRAMAP_RECEIVE_NATIVE__ = message => {
      window.dispatchEvent(new CustomEvent('astramap-native', { detail: message }))
    }
    window.addEventListener('astramap-native', onNativeMessage)
    postNative({ type: 'ready' })
    return () => {
      window.removeEventListener('astramap-native', onNativeMessage)
      delete nativeWindow().__ASTRAMAP_RECEIVE_NATIVE__
    }
  }, [followDevice, mode])

  useEffect(() => {
    if (nativeWindow().ReactNativeWebView) return
    if (!navigator.geolocation) { setLocationStatus('error'); return }
    let watchId: number | null = null
    const onPosition = (position: GeolocationPosition) => {
      const coordinates = { latitude: position.coords.latitude, longitude: position.coords.longitude }
      setNativeObserverLocation(coordinates)
      setDeviceLocation(coordinates)
      setLocationStatus('ready')
    }
    const onError = (error: GeolocationPositionError) => setLocationStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'error')
    navigator.geolocation.getCurrentPosition(position => {
      onPosition(position)
      watchId = navigator.geolocation.watchPosition(onPosition, onError, { enableHighAccuracy: true, maximumAge: 30_000 })
    }, onError, { enableHighAccuracy: true, timeout: 20_000, maximumAge: 30_000 })
    return () => { if (watchId !== null) navigator.geolocation.clearWatch(watchId) }
  }, [])

  useEffect(() => {
    const skyActive = route.tab === 'sky' && !route.object
    const arActive = skyActive && mode === 'ar' && cameraPermission === 'granted'
    document.body.classList.toggle('native-ar', Boolean(nativeWindow().ReactNativeWebView) && arActive)
    postNative({ type: 'mode', mode, active: skyActive, followDevice })
  }, [mode, cameraPermission, followDevice, route.tab, route.object])

  useEffect(() => {
    if (mode !== 'ar' || cameraPermission !== 'granted' || route.tab !== 'sky' || route.object || !nativeWindow().ReactNativeWebView) return
    const report = () => {
      const element = document.querySelector('.camera-scene')
      if (!element) return
      const rect = element.getBoundingClientRect()
      postNative({ type: 'cameraRect', x: rect.left, y: rect.top, width: rect.width, height: rect.height, viewportWidth: window.innerWidth })
    }
    const observer = new ResizeObserver(report)
    const interval = window.setInterval(report, 700)
    const attach = () => { const element = document.querySelector('.camera-scene'); if (element) observer.observe(element); report() }
    const attachTimer = window.setTimeout(attach, 100)
    window.addEventListener('resize', report)
    window.addEventListener('scroll', report, true)
    return () => { window.clearTimeout(attachTimer); window.clearInterval(interval); window.removeEventListener('resize', report); window.removeEventListener('scroll', report, true); observer.disconnect() }
  }, [mode, cameraPermission, route.tab, route.object])

  useLayoutEffect(() => { window.scrollTo(0, scroll.current[route.key] ?? 0) }, [route])
  const weatherLatitude = Number((deviceLocation?.latitude ?? 0).toFixed(2))
  const weatherLongitude = Number((deviceLocation?.longitude ?? 0).toFixed(2))
  useEffect(() => {
    if (locationStatus !== 'ready') { setWeatherFetchState('loading'); return }
    let cancelled = false
    let hasSucceeded = false
    const controller = new AbortController()
    setWeatherReport(null)
    setWeatherFetchState('loading')
    const refresh = async () => {
      if (!hasSucceeded) setWeatherFetchState('loading')
      try {
        const report = await fetchOpenMeteoWeather(weatherLatitude, weatherLongitude, controller.signal)
        if (cancelled) return
        hasSucceeded = true
        setWeatherReport(report)
        setWeatherFetchState('ready')
      } catch {
        if (cancelled || controller.signal.aborted) return
        if (!hasSucceeded) {
          setWeatherReport(null)
          setWeatherFetchState('unavailable')
        }
      }
    }
    void refresh()
    const interval = window.setInterval(() => { void refresh() }, 15 * 60_000)
    return () => { cancelled = true; controller.abort(); window.clearInterval(interval) }
  }, [locationStatus, weatherLatitude, weatherLongitude, weatherRetry])
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(id)
  }, [toast])

  const stash = () => { scroll.current[route.key] = window.scrollY }
  const nav = (tab: Tab) => {
    if (route.key === tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    stash(); setStack([{ key: tab, tab }]); setPanel(null)
  }
  const push = (tab: Tab, object?: Celestial) => {
    const next = { key: `${tab}-${++historyId.current}`, tab, object }
    stash(); setStack(list => [...list, next])
  }
  const back = () => { stash(); setStack(list => list.length > 1 ? list.slice(0, -1) : [{ key: 'home', tab: 'home' }]) }
  const center = (object: Celestial | null, city = location) => {
    const p = position(object ?? objects[0], offset, city)
    setView({ az: p.az, alt: Math.max(12, p.alt + 2), zoom: 1 })
    setFollowDevice(false)
  }
  const panView = (next: View) => { setView(next); setFollowDevice(false) }
  const pick = (object: Celestial | null, focus = false) => {
    setSelected(object)
    if (focus && object) { center(object); setCamera(null) }
  }
  const sky = (next: SkyMode, object: Celestial) => {
    pick(object, true); setMode(next); setPanel(null)
    if (route.tab !== 'sky' || route.object) push('sky')
  }
  const showDetails = (object: Celestial) => push(route.tab, object)
  const favorite = (object: Celestial) => setFavorites(list => list.includes(object.id) ? list.filter(id => id !== object.id) : [...list, object.id])
  const close = () => setPanel(null)
  const showTonight = () => setPanel('tonight')
  const weatherConditions: WeatherConditions | null = offset === 0 ? weatherReport?.current ?? null : weatherAt(weatherReport, new Date(Date.now() + offset * 60_000))
  const weather: Weather = weatherFetchState === 'loading' ? 'loading' : weatherFetchState === 'unavailable' ? 'unavailable' : weatherStatusFor(weatherConditions)
  const retryWeather = () => setWeatherRetry(value => value + 1)
  const automaticRecommendation = useMemo(
    () => recommendCelestial(offset, location),
    [offset, location, weatherLatitude, weatherLongitude, weatherReport?.current.time],
  )
  const quickTargets = useMemo(
    () => rankObservableTargets(offset, location, weather),
    [offset, location, weather, weatherLatitude, weatherLongitude, weatherReport?.current.time],
  )
  const homeObject = homeOverride ?? automaticRecommendation
  const tonightTarget = selected ?? homeObject
  const requestCurrentLocation = () => {
    setLocationStatus('loading')
    if (nativeWindow().ReactNativeWebView) { postNative({ type: 'requestLocation' }); return }
    if (!navigator.geolocation) { setLocationStatus('error'); return }
    navigator.geolocation.getCurrentPosition(position => {
      const coordinates = { latitude: position.coords.latitude, longitude: position.coords.longitude }
      setNativeObserverLocation(coordinates); setDeviceLocation(coordinates); setLocationStatus('ready')
    }, error => setLocationStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'error'), { enableHighAccuracy: true, timeout: 20_000, maximumAge: 30_000 })
  }
  const openLocationSettings = () => postNative({ type: 'openLocationSettings' })

  if (locationStatus !== 'ready') return <main className="location-gate" aria-labelledby="location-gate-title">
    <div className="location-gate-icon"><Icon name="pin" size={27} /></div>
    <p className="eyebrow">ASTRAMAP · OBSERVING LOCATION</p>
    <h1 id="location-gate-title">{locationStatus === 'loading' ? '현재 위치를 확인하고 있어요' : locationStatus === 'denied' ? '현재 위치 권한이 필요해요' : '현재 위치를 불러오지 못했어요'}</h1>
    <p>{locationStatus === 'loading' ? '천체의 위치와 관측 조건을 계산하려면 기기의 위치가 필요합니다.' : locationStatus === 'denied' ? '기기 설정에서 AstraMap의 위치 접근을 허용해 주세요. 허용 후 현재 위치 기준으로 천체 위치와 날씨를 계산합니다.' : '위치 서비스가 켜져 있는지 확인한 뒤 다시 시도해 주세요.'}</p>
    {locationStatus !== 'loading' && <button className="button button-primary" onClick={requestCurrentLocation}>다시 시도</button>}
    {locationStatus === 'denied' && nativeWindow().ReactNativeWebView && <button className="text-button" onClick={openLocationSettings}>기기 설정 열기</button>}
  </main>

  return <div className={`app-shell section-${route.object ? 'detail' : route.tab}`}>
    <header className="app-header"><div className="shell-width header-row"><button className="brand" onClick={() => nav('home')} aria-label="AstraMap 홈"><BrandMark /><span>AstraMap</span></button><div className="header-end"><span className="header-time">{demoTime().time} <small>KST</small></span></div></div></header>
    <main id="main-content">
      {route.object ? <Detail key={route.key} object={route.object} offset={offset} location={location} weather={weather} favorite={favorites.includes(route.object.id)} onFavorite={() => favorite(route.object!)} onBack={back} onSky={() => sky('map', route.object!)} onAr={() => sky('ar', route.object!)} /> :
        route.tab === 'home' ? <Home location={location} locationLabel="현재 위치" offset={offset} weather={weather} weatherConditions={weatherConditions} layers={layers} quickTargets={quickTargets} selected={homeObject} isRecommended={!homeOverride} onPick={setHomeOverride} onResetRecommendation={() => setHomeOverride(null)} onTime={setOffset} onSky={object => sky('map', object)} onAr={object => sky('ar',object)} onDetails={showDetails} onWeather={() => setPanel('weather')} onRetry={retryWeather} /> :
        route.tab === 'sky' ? <Sky mode={mode} onMode={setMode} selected={selected} onPick={pick} offset={offset} onTime={setOffset} location={location} weather={weather} layers={layers} quickTargets={quickTargets} view={view} onView={panView} followDevice={followDevice} onToggleFollow={() => setFollowDevice(value => !value)} camera={camera} onCamera={setCamera} cameraPermission={cameraPermission} onPermission={grant => { if (grant && nativeWindow().ReactNativeWebView) postNative({ type: 'requestCameraPermission' }); else setCameraPermission(grant ? 'granted' : 'denied') }} correction={correction} trail={trail} onTrail={() => setTrail(value => !value)} onLayers={() => setPanel('layers')} onTonight={showTonight} onCalibrate={() => setPanel('calibration')} onExpected={() => setPanel('expected')} onSettings={() => push('settings')} onDetails={showDetails} onBack={stack.length > 1 ? back : undefined} /> :
        route.tab === 'catalog' ? <Catalog query={query} onQuery={setQuery} category={category} onCategory={setCategory} favorites={favorites} onFavorite={favorite} offset={offset} location={location} weather={weather} onDetails={showDetails} /> :
        <Settings camera={cameraPermission} notifications={notifications} onCameraPermission={() => setCameraPermission(value => value === 'granted' ? 'denied' : 'granted')} onNotifications={() => setNotifications(value => !value)} onPanel={setPanel} />}
    </main>
    <nav className="bottom-nav" aria-label="주 메뉴"><div>{tabs.map(t => <button key={t.id} aria-current={t.id === route.tab ? 'page' : undefined} onClick={() => nav(t.id)}><Icon name={t.icon} size={21} /><span>{t.label}</span></button>)}</div></nav>
    {toast && <div className="toast" role="status"><Icon name="check" size={18} />{toast}</div>}
    {panel && <Modal key={panel} title={panelTitles[panel]} onClose={close}>
      {panel === 'calibration' ? <Calibration initial={correction} onClose={close} onApply={value => { setCorrection(value); close(); setToast('방향 보정을 적용했어요.') }} /> :
        panel === 'layers' ? <LayerControls layers={layers} onChange={setLayers} /> :
        panel === 'weather' ? <WeatherDetails locationLabel={locationLabel} weather={weather} conditions={weatherConditions} report={weatherReport} offset={offset} onRetry={retryWeather} /> :
        panel === 'tonight' ? <><Tonight offset={offset} location={location} weather={weather} selected={tonightTarget} quickTargets={quickTargets} onPick={pick} onFind={object => sky('map', object)} onTime={setOffset} /><TimeDock offset={offset} onTime={setOffset} compact /></> :
        panel === 'expected' ? <><p className="modal-copy">현재 위치와 시각을 기준으로 천체의 예상 위치를 표시해요. 건물이나 구름에 가려질 수 있어요.</p><p className="modal-copy">시각을 바꾸면 도시 배경은 그대로 있고 천체 표식만 움직여요. 건물이나 구름에 가려졌는지는 표시하지 않아요.</p></> :
        <><p className="modal-copy">AstraMap은 도심에서도 관심 있는 천체의 방향과 관측하기 좋은 시간대를 찾아볼 수 있는 밤하늘 관측 앱이에요.</p><p className="modal-copy">천체 위치와 날씨는 관측 계획을 위한 참고 정보예요. 날씨는 Open-Meteo 예보 모델을 주기적으로 조회하며 현장 관측값과 다를 수 있어요. 기기 방향 센서는 하늘 지도와 AR의 방향을 맞추는 데 사용돼요.</p><p className="modal-copy">심원천체 목록은 Mattia Verga의 <a href="https://github.com/mattiaverga/OpenNGC" target="_blank" rel="noreferrer">OpenNGC</a>에서 필요한 항목을 추려 화면에 맞게 변환했어요. <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>에 따라 제공되며, 출처와 변경 내용은 프로젝트 자료 폴더에서 확인할 수 있어요.</p></>}
    </Modal>}
  </div>
}
