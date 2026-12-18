import { useEffect, useMemo, useState } from 'react'
import { directionFor, locations, matchesObject, objects, position } from './astronomy'
import type { Celestial, Layers, Weather } from './astronomy'
import { EmptyState, Modal, ObjectArt, SearchBox, TimeDock } from './components'
import Icon from './icons'
import { CameraScene, Dome, StarChart, defaultView } from './SkyGraphic'
import type { CameraView, Correction, View } from './SkyGraphic'
import { sortByObservability } from './recommendation'

export type SkyMode = 'map' | 'dome' | 'ar'
export type CameraPermission = 'prompt' | 'granted' | 'denied'

export default function Sky({ mode, onMode, selected, onPick, offset, onTime, location, weather, layers, quickTargets, view, onView, followDevice, onToggleFollow, camera, onCamera, cameraPermission, onPermission, correction, trail, onTrail, onLayers, onTonight, onCalibrate, onExpected, onSettings, onDetails, onBack }: {
  mode: SkyMode; onMode: (mode: SkyMode) => void; selected: Celestial | null; onPick: (object: Celestial | null, center?: boolean) => void;
  offset: number; onTime: (offset: number) => void; location: number; weather: Weather; layers: Layers; quickTargets: Celestial[]; view: View; onView: (view: View) => void; followDevice: boolean; onToggleFollow: () => void;
  camera: CameraView | null; onCamera: (view: CameraView) => void; cameraPermission: CameraPermission; onPermission: (grant: boolean) => void;
  correction: Correction; trail: boolean; onTrail: () => void; onLayers: () => void; onTonight: () => void;
  onCalibrate: () => void; onExpected: () => void; onSettings: () => void; onDetails: (object: Celestial) => void; onBack?: () => void;
}) {
  const [search, setSearch] = useState(false)
  const [query, setQuery] = useState('')
  const [visibleSearchCount, setVisibleSearchCount] = useState(60)
  const [showTarget, setShowTarget] = useState(true)
  const matchingSearchResults = useMemo(() => objects.filter(object => matchesObject(object, query)), [query])
  const rankedSearchResults = useMemo(() => sortByObservability(matchingSearchResults, offset, location, weather), [matchingSearchResults, offset, location, weather])
  const visibleSearchResults = rankedSearchResults.slice(0, visibleSearchCount)
  useEffect(() => setVisibleSearchCount(60), [query])
  const accessible = mode !== 'ar' || cameraPermission === 'granted'
  const p = selected ? position(selected, offset, location) : null
  const selectSearchResult = (object: Celestial) => {
    if (mode === 'ar') {
      setShowTarget(true)
      onPick(object)
    } else onPick(object, true)
    setSearch(false)
    setQuery('')
    setVisibleSearchCount(60)
  }
  return <div className={`shell-width sky-screen sky-${mode}`}>
    <h1 className="sr-only">하늘</h1>
    <div className="sky-toolbar">
      {onBack && <button className="icon-button sky-back" onClick={onBack} aria-label="이전 화면"><Icon name="back" /></button>}
      <div className="mode-switch" role="group" aria-label="하늘 모드">
        <button onClick={() => onMode('map')} aria-pressed={mode !== 'ar'}>하늘 지도</button>
        <button onClick={() => onMode('ar')} aria-pressed={mode === 'ar'}>카메라 AR</button>
      </div>
      <div className="sky-tools">
        {mode === 'dome' && <button className={`icon-button device-follow ${followDevice ? 'is-active' : ''}`} onClick={onToggleFollow} aria-label={followDevice ? '기기 방향 따라가기 끄기' : '기기 방향 따라가기 켜기'} aria-pressed={followDevice} title={followDevice ? '기기 방향 따라가기 켜짐' : '기기 방향 따라가기 꺼짐'}><Icon name="target" /></button>}
        <button className="icon-button" onClick={() => setSearch(true)} aria-label="천체 검색" title="천체 검색"><Icon name="search" /></button>
        <button className="icon-button" onClick={onLayers} aria-label="표시 항목" title="표시 항목"><Icon name="layers" /></button>
      </div>
    </div>
    {!accessible ? <section className="permission-state" aria-label="카메라 권한">
      <EmptyState icon="camera" title={cameraPermission === 'prompt' ? 'AR로 천체를 찾아볼까요?' : '카메라를 사용할 수 없어요'} description={cameraPermission === 'prompt' ? '기기 카메라를 켜지 않고 도시 배경에서 천체의 예상 위치를 확인할 수 있어요.' : '설정에서 카메라 권한을 바꾸거나, 하늘 지도를 계속 이용할 수 있어요.'}>
        {cameraPermission === 'prompt' ? <><button className="button button-primary" onClick={() => onPermission(true)}>카메라 허용</button><button className="button button-secondary" onClick={() => onPermission(false)}>허용 안 함</button></> : <><button className="button button-primary" onClick={onSettings}>권한 설정</button><button className="button button-secondary" onClick={() => onMode('map')}>하늘 지도 계속 보기</button></>}
      </EmptyState>
    </section> : <>
      <div className="sky-layout">
      <section className="sky-viewport" aria-label={mode === 'dome' ? '천구' : mode === 'ar' ? '도시 AR' : '하늘 지도'}>
        {mode === 'ar' ? <CameraScene selected={selected} showTarget={showTarget} offset={offset} location={location} heading={camera} correction={correction} layers={layers} path={trail} onHeading={onCamera} onPick={onPick} /> :
          <div className={`map-scene ${mode === 'dome' ? 'dome-scene' : ''}`}>
            {mode === 'map' ? <StarChart variant="map" view={view} offset={offset} location={location} selected={selected} layers={layers} onView={onView} onPick={onPick} /> :
              <Dome offset={offset} location={location} selected={selected} layers={layers} orientationAz={view.az} onFocus={(next, object) => { if (object) onPick(object); onView(next); onMode('map') }} />}
            <div className="viewport-top"><span>{mode === 'dome' ? '천구 · 전체 방향' : `${locations[location].name} · ${directionFor(view.az)}쪽`}</span><button className="scene-button" onClick={() => onMode(mode === 'dome' ? 'map' : 'dome')}><Icon name={mode === 'dome' ? 'back' : 'globe'} size={18} />{mode === 'dome' ? '지도로' : '천구'}</button></div>
            {mode === 'map' && <div className="map-chart-tools" role="group" aria-label="하늘 지도 확대와 위치 조절"><button className="icon-button" onClick={() => onView({ ...view, zoom: Math.min(3.5, view.zoom + .35) })} disabled={view.zoom >= 3.5} aria-label="하늘 지도 확대" title="하늘 지도 확대"><Icon name="zoomIn" size={18} /></button><button className="icon-button" onClick={() => onView({ ...view, zoom: Math.max(.7, view.zoom - .35) })} disabled={view.zoom <= .7} aria-label="하늘 지도 축소" title="하늘 지도 축소"><Icon name="zoomOut" size={18} /></button><button className="icon-button" onClick={() => onView(defaultView)} disabled={view.az === defaultView.az && view.alt === defaultView.alt && view.zoom === defaultView.zoom} aria-label="하늘 지도 원위치" title="하늘 지도 원위치"><Icon name="refresh" size={17} /></button></div>}
            {mode === 'map' && selected && <div className="chart-trail-legend" aria-label="천체 이동 경로 범례"><span className="chart-trail-key-past">과거</span><span className="chart-trail-key-now">현재</span><span className="chart-trail-key-future">미래</span><small>1시간 간격</small></div>}
            {mode === 'map' && <button className={`scene-button recenter ${followDevice ? 'is-active' : ''}`} onClick={onToggleFollow} aria-label={followDevice ? '기기 방향 따라가기 끄기' : '기기 방향 따라가기 켜기'} aria-pressed={followDevice} title={followDevice ? '기기 방향 따라가는 중 · 눌러서 끄기' : '기기 방향 따라가기'}><Icon name="target" size={19} />{followDevice ? '방향 따라가는 중' : '방향 따라가기'}</button>}
            {mode === 'dome' && <div className="dome-tip">방향을 눌러 지도에서 확대</div>}
          </div>}
        {mode === 'ar' && <div className="ar-tools"><button className="text-button" onClick={() => setShowTarget(value => !value)} aria-pressed={showTarget}><Icon name="target" size={18} />{showTarget ? '천체 안내 끄기' : '천체 안내 켜기'}</button><button className="text-button" onClick={onTrail} aria-pressed={trail}><Icon name="path" size={18} />이동 경로</button><button className="text-button" onClick={onCalibrate}><Icon name="target" size={18} />방향 보정</button></div>}
        <TimeDock offset={offset} onTime={onTime} coordinates={p ? `${p.direction} ${Math.round(p.az)}° · 고도 ${Math.round(p.alt)}°` : undefined} />
      </section>
      <aside className="sky-summary">
        <div className="sky-summary-top"><span>{mode === 'ar' ? '카메라 AR' : mode === 'dome' ? '천구' : '하늘 지도'}</span><button className="text-button" onClick={onTonight}><Icon name="clock" size={17} />오늘 밤</button></div>
        {selected && p ? <>
          <div className="sky-picked"><ObjectArt object={selected} /><div><h2>{selected.name}</h2><p lang="en">{selected.english}</p></div><button className="icon-button" onClick={() => onPick(null)} aria-label="천체 선택 해제"><Icon name="close" size={18} /></button></div>
          <dl className="metric-pair"><div><dt>방위</dt><dd>{p.direction} {Math.round(p.az)}°</dd></div><div><dt>고도</dt><dd>{Math.round(p.alt)}°</dd></div></dl>
          {p.alt <= 0 && <p className="summary-note">지평선 아래에 있어요. 다른 시간대를 살펴보세요.</p>}
          {mode === 'ar' && <p className="summary-note">센서에 따라 방향이 틀어질 수 있어요.</p>}
          <div className="summary-actions"><button className="button button-secondary" onClick={() => onDetails(selected)}>천체 상세<Icon name="chevron" size={17} /></button>{mode === 'ar' ? <button className="button button-secondary" onClick={onExpected}><Icon name="info" size={17} />예상 위치</button> : <button className="button button-secondary" onClick={() => onMode('ar')}><Icon name="camera" size={18} />AR로 찾기</button>}</div>
        </> : <><h2 className="unselected-title">{directionFor(view.az)}쪽 하늘</h2><p className="summary-note">천체를 누르거나 이름을 검색해 보세요.</p>{mode === 'ar' && <button className="text-button" onClick={onExpected}><Icon name="info" size={16} />예상 위치 안내</button>}</>}
      </aside>
      </div>
      <section className="sky-recommendations" aria-labelledby="sky-recommended-heading">
        <div className="section-heading home-recommendation-heading"><div className="home-recommendation-heading-copy"><h2 id="sky-recommended-heading">지금 보기 좋은 천체</h2><span className="quiet">현재 고도·밝기·관측 조건순</span></div></div>
        <div className="object-list">{quickTargets.map(object => <button className="home-object-row" key={object.id} onClick={() => {
          if (mode === 'ar') { setShowTarget(true); onPick(object) }
          else onPick(object, mode === 'map')
        }} aria-label={`${object.name} 선택`} aria-pressed={selected?.id === object.id}><ObjectArt object={object} /><span><strong>{object.name}</strong><small lang="en">{object.english}</small></span><span className="quiet">{position(object, offset, location).direction}쪽</span><Icon name="chevron" size={16} /></button>)}{quickTargets.length === 0 && <p className="quiet">현재 하늘이 밝거나 관측 가능한 주요 천체가 없어요. 시각을 바꿔 확인해 보세요.</p>}</div>
      </section>
    </>}
    {search && <Modal title="천체 찾기" onClose={() => setSearch(false)}><SearchBox value={query} onChange={setQuery} label="한글, 영문, 번호 검색" autoFocus /><div className="search-results">
      <p className="catalog-sort-note" role="status">{query ? `검색 결과 ${matchingSearchResults.length}개 · 현재 고도·밝기·도심 관측 조건순` : `현재 하늘에서 관측하기 좋은 순서 · ${matchingSearchResults.length}개`}</p>
      {visibleSearchResults.map(object => <button className="choice" key={object.id} onClick={() => selectSearchResult(object)}><ObjectArt object={object} /><span>{object.name}<small>{object.english} · {object.code}</small></span><Icon name="chevron" size={18} /></button>)}
      {rankedSearchResults.length > visibleSearchCount && <button className="button button-secondary catalog-more" onClick={() => setVisibleSearchCount(count => count + 60)}>더 보기 · {visibleSearchCount} / {rankedSearchResults.length}</button>}
      {!matchingSearchResults.length && <p className="modal-copy">검색 결과가 없어요.</p>}
    </div></Modal>}
  </div>
}
