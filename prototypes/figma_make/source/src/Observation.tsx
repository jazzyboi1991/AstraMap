import { useMemo, useState } from 'react'
import { asset, demoTime, matchesObject, maxTime, midnight, minTime, objects, outlook, position, timeAboveHorizon } from './astronomy'
import type { Category, Celestial, Layers, Weather } from './astronomy'
import { Modal, ObjectArt, SearchBox, TimeDock } from './components'
import Icon from './icons'
import { StarChart, homeView } from './SkyGraphic'
import { describeWeather, formatWeatherTime, windDirectionLabel } from './weather'
import type { WeatherConditions, WeatherReport } from './weather'

const percent = (time: number) => `${(time - minTime) / (maxTime - minTime) * 100}%`

export function Tonight({ offset, location, weather, selected, quickTargets, onPick, onFind, onTime }: {
  offset: number; location: number; weather: Weather; selected: Celestial; quickTargets: Celestial[]; onPick: (object: Celestial) => void; onFind: (object: Celestial) => void; onTime: (offset: number) => void;
}) {
  const time = demoTime(offset), view = outlook(selected, weather, position(selected, offset, location).alt)
  return <div className="night-panel">
    <div className="schedule-meta"><span>지평선 위에 있는 시간</span><strong>{time.day > 8 ? '내일 ' : ''}{time.time} <span>선택</span></strong></div>
    <div className="night-table">
      <div className="night-axis"><span /><div>{[minTime, -180, 0, 180, maxTime].map(mark => <span key={mark}>{demoTime(mark).time.slice(0, 2)}시</span>)}<input type="range" min={minTime} max={maxTime} step={15} value={offset} onChange={event => onTime(Number(event.target.value))} aria-label="오늘 밤 관측 시각" aria-valuetext={`${time.date} ${time.time}`} /></div></div>
      <div className="night-rows">
        {quickTargets.slice(0, 3).map(object => {
          const interval = timeAboveHorizon(object, location)
          return <button className="night-row" key={object.id} aria-pressed={selected.id === object.id} onClick={() => onPick(object)} aria-label={`${object.name}${interval ? `, ${demoTime(interval[0]).time}부터 ${demoTime(interval[1]).time}까지 지평선 위` : ', 지평선 아래'}`}>
            <span>{object.name}</span><span className="night-track"><i className="night-midnight" style={{ left: percent(midnight) }} />{interval && <i className="night-interval" style={{ left: percent(interval[0]), right: `calc(100% - ${percent(interval[1])})` }} />}<i className="night-selected" style={{ left: percent(offset) }} /></span>
          </button>
        })}
        {quickTargets.length === 0 && <p className="quiet night-empty">현재 조건에서 관측하기 좋은 천체가 없어요.</p>}
      </div>
    </div>
    <div className="night-footer"><div><strong>{selected.name} · {view.label}</strong><p>{view.reason}</p></div><button className="text-button" onClick={() => onFind(selected)}>찾기<Icon name="arrow" size={17} /></button></div>
  </div>
}

export function WeatherDetails({ locationLabel, weather, conditions, report, offset, onRetry }: {
  locationLabel: string; weather: Weather; conditions: WeatherConditions | null; report: WeatherReport | null; offset: number; onRetry: () => void;
}) {
  const time = demoTime(offset)
  const value = (number: number | null, suffix = '') => number === null ? '정보 없음' : `${Math.round(number)}${suffix}`
  const rows: [string, string][] = conditions ? [
    ['상태', describeWeather(conditions.weatherCode)],
    ['기온 · 체감', `${value(conditions.temperatureC, '°')} · ${value(conditions.apparentTemperatureC, '°')}`],
    ['구름량', value(conditions.cloudCoverPercent, '%')],
    ['강수 확률', value(conditions.precipitationProbabilityPercent, '%')],
    ['강수량', conditions.precipitationMm === null ? '정보 없음' : `${conditions.precipitationMm.toFixed(1)} mm`],
    ['바람', `${windDirectionLabel(conditions.windDirectionDegrees)} ${conditions.windSpeedMs === null ? '' : `${conditions.windSpeedMs.toFixed(1)} m/s`}`.trim()],
    ['습도', value(conditions.humidityPercent, '%')],
  ] : []
  return <>
    <p className="modal-copy">{locationLabel} · {time.date} {time.time} KST</p>
    {weather === 'loading' ? <p className="weather-message" role="status">날씨를 불러오는 중이에요.</p> : weather === 'unavailable' ? <div className="weather-message"><p>날씨 정보를 불러오지 못했어요.</p><button className="button button-secondary" onClick={onRetry}>다시 시도</button></div> :
      <dl className="data-rows">{rows.map(([title,value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>}
    {report && <p className="modal-copy">최근 모델 시각: {formatWeatherTime(report.current.time)} KST</p>}
    <p className="modal-copy">날씨 출처: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>. 예보 모델 기반 추정치이며 현장 실측과 다를 수 있어요. 날씨 조회에는 선택한 위치의 위·경도(소수점 둘째 자리까지)가 전송됩니다.</p>
  </>
}

type PickerCategory = '전체' | Exclude<Category, '전체' | '즐겨찾기'>
const pickerCategories: PickerCategory[] = ['전체', '태양계', '별', '별자리', '심원천체']

function HomeObjectPicker({ selected, onPick, onClose }: { selected: Celestial; onPick: (object: Celestial) => void; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<PickerCategory>('전체')
  const matching = useMemo(() => objects.filter(object => matchesObject(object, query) && (category === '전체' || object.category === category)), [query, category])
  const primarySuggestions = query.trim() ? matching : matching.filter(object => object.primary)
  const suggestions = primarySuggestions.length ? primarySuggestions : matching
  const results = suggestions.slice(0, 40)
  return <Modal title="천체 선택" onClose={onClose}>
    <p className="modal-copy">선택하면 오늘의 하늘과 추천 천체가 바뀝니다. 이름이나 목록 번호로 검색해 보세요.</p>
    <SearchBox value={query} onChange={setQuery} label="천체 이름 또는 번호 검색" autoFocus />
    <div className="home-picker-categories" role="group" aria-label="천체 분류">
      {pickerCategories.map(item => <button key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
    </div>
    <p className="home-picker-status" role="status">{query.trim() ? `검색 결과 ${matching.length}개${matching.length > 40 ? ' · 처음 40개 표시' : ''}` : '주요 천체를 먼저 보여드려요. 검색하면 전체 도감에서 찾습니다.'}</p>
    <div className="home-picker-results">
      {results.map(object => <button className="choice" key={object.id} aria-pressed={selected.id === object.id} onClick={() => { onPick(object); onClose() }}>
        <ObjectArt object={object} /><span>{object.name}<small>{object.english} · {object.code}</small></span>{selected.id === object.id ? <Icon name="check" size={18} /> : <Icon name="chevron" size={18} />}
      </button>)}
      {!results.length && <p className="modal-copy">검색 결과가 없어요. 이름이나 번호를 다시 확인해 주세요.</p>}
    </div>
  </Modal>
}

export default function Home({ location, locationLabel, offset, weather, weatherConditions, layers, quickTargets, selected, isRecommended, onPick, onResetRecommendation, onTime, onSky, onAr, onDetails, onWeather, onRetry }: {
  location: number; locationLabel: string; offset: number; weather: Weather; weatherConditions: WeatherConditions | null; layers: Layers; quickTargets: Celestial[]; selected: Celestial; isRecommended: boolean; onPick: (object: Celestial | null) => void; onResetRecommendation: () => void;
  onTime: (offset: number) => void; onSky: (object: Celestial) => void; onAr: (object: Celestial) => void; onDetails: (object: Celestial) => void; onWeather: () => void; onRetry: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [homeChartView, setHomeChartView] = useState(homeView)
  const [chartSelection, setChartSelection] = useState<Celestial | null>(null)
  const curr = position(selected, offset, location), time = demoTime(offset), view = outlook(selected, weather, curr.alt)
  const selectObject = (object: Celestial | null) => {
    setChartSelection(object)
    if (!object) return
    onPick(object)
    const target = position(object, offset, location)
    setHomeChartView(current => ({ ...current, az: target.az, alt: target.alt }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return <>
    <section className="home-scene" aria-labelledby="home-heading">
      <img className="home-horizon" src={asset('cheongju-horizon')} alt="" />
      <div className="home-veil" />
      <div className="shell-width home-scene-content">
        <div className="home-heading"><div className="eyebrow"><span />{locationLabel} <i /> {time.date.split('일 ')[0]}일</div><h1 id="home-heading">오늘의 하늘</h1></div>
        <div className="home-chart">
          <StarChart variant="home" view={homeChartView} location={location} offset={offset} selected={chartSelection} layers={layers} onPick={selectObject} onView={setHomeChartView} />
          {chartSelection && <div className="chart-trail-legend" aria-label="천체 이동 경로 범례"><span className="chart-trail-key-past">과거</span><span className="chart-trail-key-now">현재</span><span className="chart-trail-key-future">미래</span><small>1시간 간격</small></div>}
          <div className="home-chart-tools" role="group" aria-label="천구 확대와 위치 조절"><button className="icon-button" onClick={() => setHomeChartView(current => ({ ...current, zoom: Math.min(3.5, current.zoom + .35) }))} disabled={homeChartView.zoom >= 3.5} aria-label="천구 확대" title="천구 확대"><Icon name="zoomIn" size={18} /></button><button className="icon-button" onClick={() => setHomeChartView(current => ({ ...current, zoom: Math.max(.7, current.zoom - .35) }))} disabled={homeChartView.zoom <= .7} aria-label="천구 축소" title="천구 축소"><Icon name="zoomOut" size={18} /></button><button className="icon-button" onClick={() => setHomeChartView(homeView)} disabled={homeChartView.az === homeView.az && homeChartView.alt === homeView.alt && homeChartView.zoom === homeView.zoom} aria-label="천구 원위치" title="천구 원위치"><Icon name="refresh" size={17} /></button></div>
        </div>
        <div className="home-dial"><TimeDock offset={offset} onTime={onTime} compact /></div>
      </div>
    </section>
    <div className="shell-width home-content">
      <section className="home-feature" aria-label="현재 선택한 천체">
        <div className="feature-object">
          <ObjectArt object={selected} />
          <div className="feature-copy"><div className="home-feature-topline"><span className="feature-kicker">{isRecommended ? '오늘의 추천' : '선택한 천체'}</span><div className="home-feature-controls">{!isRecommended && <button className="text-button home-reset-target" onClick={() => { onResetRecommendation(); setChartSelection(null) }}>추천으로</button>}<button className="text-button home-pick-trigger" onClick={() => setPickerOpen(true)}><Icon name="search" size={16} />다른 천체 선택</button></div></div><h2><button onClick={() => onDetails(selected)}>{selected.name}<Icon name="chevron" size={18} /></button> <span lang="en">{selected.english}</span></h2><div className="feature-coordinates"><span><Icon name="compass" size={15} />{curr.direction}쪽 <b>{Math.round(curr.az)}°</b></span><span><Icon name="altitude" size={15} />고도 <b>{Math.round(curr.alt)}°</b></span></div><p>{view.reason}</p></div>
        </div>
        <div className="feature-actions"><div className="home-buttons"><button className="button button-primary" onClick={() => onSky(selected)}><Icon name="target" size={19} />하늘에서 찾기</button><button className="button button-secondary" onClick={() => onAr(selected)}><Icon name="camera" size={18} />카메라 AR</button></div>
          <div className="home-weather">
            <button className="weather-link" onClick={onWeather}><Icon name="cloud" size={19} /><span>{weather === 'unavailable' ? '날씨 정보를 불러오지 못했어요' : weather === 'loading' ? '날씨 불러오는 중' : `${describeWeather(weatherConditions?.weatherCode ?? null)} · 구름 ${weatherConditions?.cloudCoverPercent ?? '—'}%`}</span><Icon name="chevron" size={15} /></button>
            {weather === 'unavailable' && <button className="text-button retry" onClick={onRetry}>다시 시도</button>}
          </div>
          {(weather === 'cloudy' || curr.alt <= 0) && <button className="text-button" onClick={() => document.getElementById('home-tonight')?.scrollIntoView({ block: 'start', behavior: 'smooth' })}>다른 시간대 보기<Icon name="down" size={15} /></button>}
        </div>
      </section>
      <div className="home-lower">
        <section className="home-tonight" id="home-tonight" aria-labelledby="tonight-heading"><div className="section-heading"><h2 id="tonight-heading">오늘 밤</h2><span className="quiet">관측 시간표</span></div><Tonight offset={offset} location={location} weather={weather} selected={selected} quickTargets={quickTargets} onPick={selectObject} onFind={onSky} onTime={onTime} /></section>
        <section aria-labelledby="recommended-heading"><div className="section-heading home-recommendation-heading"><div className="home-recommendation-heading-copy"><h2 id="recommended-heading">지금 보기 좋은 천체</h2><span className="quiet">현재 고도·밝기·관측 조건순</span></div><button className="text-button" onClick={() => setPickerOpen(true)}>전체에서 찾기<Icon name="search" size={16} /></button></div>
          <div className="object-list">{quickTargets.map(object => <button className="home-object-row" key={object.id} onClick={() => selectObject(object)} aria-label={`${object.name} 선택`} aria-pressed={selected.id === object.id}><ObjectArt object={object} /><span><strong>{object.name}</strong><small lang="en">{object.english}</small></span><span className="quiet">{position(object, offset, location).direction}쪽</span><Icon name="chevron" size={16} /></button>)}{quickTargets.length === 0 && <p className="quiet">현재 하늘이 밝거나 관측 가능한 주요 천체가 없어요. 시각을 바꿔 확인해 보세요.</p>}</div>
        </section>
      </div>
      <p className="demo-note">날씨 출처: Open-Meteo · 예보 모델 기반 참고 정보이며 실제 관측과 다를 수 있어요.</p>
    </div>
    {pickerOpen && <HomeObjectPicker selected={selected} onPick={selectObject} onClose={() => setPickerOpen(false)} />}
  </>
}
