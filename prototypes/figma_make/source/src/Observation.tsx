import { asset, demoTime, locations, maxTime, midnight, minTime, objects, outlook, position, timeAboveHorizon } from './astronomy'
import type { Celestial, Layers, Weather } from './astronomy'
import { ObjectArt, TimeDock } from './components'
import Icon from './icons'
import { StarChart, homeView } from './SkyGraphic'

const percent = (time: number) => `${(time - minTime) / (maxTime - minTime) * 100}%`

export function Tonight({ offset, location, weather, selected, onPick, onFind, onTime }: {
  offset: number; location: number; weather: Weather; selected: Celestial; onPick: (object: Celestial) => void; onFind: (object: Celestial) => void; onTime: (offset: number) => void;
}) {
  const time = demoTime(offset), view = outlook(selected, weather, position(selected, offset, location).alt)
  return <div className="night-panel">
    <div className="schedule-meta"><span>지평선 위에 있는 시간</span><strong>{time.day > 8 ? '내일 ' : ''}{time.time} <span>선택</span></strong></div>
    <div className="night-table">
      <div className="night-axis"><span /><div><span>18시</span><span>21시</span><span>자정</span><span>03시</span><span>06시</span><input type="range" min={minTime} max={maxTime} step={15} value={offset} onChange={event => onTime(Number(event.target.value))} aria-label="오늘 밤 관측 시각" aria-valuetext={`${time.date} ${time.time}`} /></div></div>
      <div className="night-rows">
        {objects.slice(0, 3).map(object => {
          const interval = timeAboveHorizon(object, location)
          return <button className="night-row" key={object.id} aria-pressed={selected.id === object.id} onClick={() => onPick(object)} aria-label={`${object.name}${interval ? `, ${demoTime(interval[0]).time}부터 ${demoTime(interval[1]).time}까지 지평선 위` : ', 지평선 아래'}`}>
            <span>{object.name}</span><span className="night-track"><i className="night-midnight" style={{ left: percent(midnight) }} />{interval && <i className="night-interval" style={{ left: percent(interval[0]), right: `calc(100% - ${percent(interval[1])})` }} />}<i className="night-selected" style={{ left: percent(offset) }} /></span>
          </button>
        })}
      </div>
    </div>
    <div className="night-footer"><div><strong>{selected.name} · {view.label}</strong><p>{view.reason}</p></div><button className="text-button" onClick={() => onFind(selected)}>찾기<Icon name="arrow" size={17} /></button></div>
  </div>
}

export function WeatherDetails({ location, weather, onRetry }: { location: number; weather: Weather; onRetry: () => void }) {
  return <>
    <p className="modal-copy">{locations[location].name} · {demoTime().date} {demoTime().time} KST</p>
    {weather === 'loading' ? <p className="weather-message" role="status">날씨를 불러오는 중이에요.</p> : weather === 'unavailable' ? <div className="weather-message"><p>날씨 정보를 불러오지 못했어요.</p><button className="button button-secondary" onClick={onRetry}>다시 시도</button></div> :
      <dl className="data-rows">{[['구름량', weather === 'cloudy' ? '87%' : '18%'], ['강수 확률', weather === 'cloudy' ? '40%' : '10%'], ['바람', '북서풍 2.4 m/s'], ['습도', weather === 'cloudy' ? '81%' : '56%'], ['가시거리', weather === 'cloudy' ? '8 km' : '16 km']].map(([title,value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>}
    <p className="modal-copy">출처: AstraMap 참고 자료. 실시간 기상 정보는 제공하지 않아요.</p>
  </>
}

export default function Home({ location, offset, weather, layers, selected, onPick, onTime, onSky, onAr, onDetails, onCatalog, onWeather, onRetry }: {
  location: number; offset: number; weather: Weather; layers: Layers; selected: Celestial; onPick: (object: Celestial) => void;
  onTime: (offset: number) => void; onSky: (object: Celestial) => void; onAr: (object: Celestial) => void; onDetails: (object: Celestial) => void; onCatalog: () => void; onWeather: () => void; onRetry: () => void;
}) {
  const curr = position(selected, offset, location), time = demoTime(offset), view = outlook(selected, weather, curr.alt)
  return <>
    <section className="home-scene" aria-labelledby="home-heading">
      <img className="home-horizon" src={asset('cheongju-horizon')} alt="" />
      <div className="home-veil" />
      <div className="shell-width home-scene-content">
        <div className="home-heading"><div className="eyebrow"><span />{locations[location].name} <i /> {time.date.split('일 ')[0]}일</div><h1 id="home-heading">오늘의 하늘</h1></div>
        <div className="home-chart"><StarChart variant="home" view={homeView} location={location} offset={offset} selected={selected} layers={layers} onPick={onPick} /></div>
        <div className="home-dial"><TimeDock offset={offset} onTime={onTime} compact /></div>
      </div>
    </section>
    <div className="shell-width home-content">
      <section className="home-feature" aria-label="오늘의 추천">
        <div className="feature-object">
          <ObjectArt object={selected} />
          <div className="feature-copy"><span className="feature-kicker">오늘의 추천</span><h2><button onClick={() => onDetails(selected)}>{selected.name}<Icon name="chevron" size={18} /></button> <span lang="en">{selected.english}</span></h2><div className="feature-coordinates"><span><Icon name="compass" size={15} />{curr.direction}쪽 <b>{curr.az}°</b></span><span><Icon name="altitude" size={15} />고도 <b>{curr.alt}°</b></span></div><p>{view.reason}</p></div>
        </div>
        <div className="feature-actions"><div className="home-buttons"><button className="button button-primary" onClick={() => onSky(selected)}><Icon name="target" size={19} />하늘에서 찾기</button><button className="button button-secondary" onClick={() => onAr(selected)}><Icon name="camera" size={18} />카메라 AR</button></div>
          <div className="home-weather">
            <button className="weather-link" onClick={onWeather}><Icon name="cloud" size={19} /><span>{weather === 'unavailable' ? '날씨 정보를 불러오지 못했어요' : weather === 'loading' ? '날씨 불러오는 중' : `구름 ${weather === 'cloudy' ? '87' : '18'}% · ${view.label}`}</span><Icon name="chevron" size={15} /></button>
            {weather === 'unavailable' && <button className="text-button retry" onClick={onRetry}>다시 시도</button>}
          </div>
          {(weather === 'cloudy' || curr.alt <= 0) && <button className="text-button" onClick={() => document.getElementById('home-tonight')?.scrollIntoView({ block: 'start' })}>다른 시간대 보기<Icon name="down" size={15} /></button>}
        </div>
      </section>
      <div className="home-lower">
        <section className="home-tonight" id="home-tonight" aria-labelledby="tonight-heading"><div className="section-heading"><h2 id="tonight-heading">오늘 밤</h2><span className="quiet">관측 시간표</span></div><Tonight offset={offset} location={location} weather={weather} selected={selected} onPick={onPick} onFind={onSky} onTime={onTime} /></section>
        <section aria-labelledby="recommended-heading"><div className="section-heading"><h2 id="recommended-heading">다른 천체</h2><button className="text-button" onClick={onCatalog}>도감 보기<Icon name="arrow" size={16} /></button></div>
          <div className="object-list">{objects.slice(0, 3).filter(object => object.id !== selected.id).map(object => <button className="home-object-row" key={object.id} onClick={() => onDetails(object)}><ObjectArt object={object} /><span><strong>{object.name}</strong><small lang="en">{object.english}</small></span><span className="quiet">{position(object, offset, location).direction}쪽</span><Icon name="chevron" size={16} /></button>)}</div>
        </section>
      </div>
      <p className="demo-note">천체 위치와 날씨는 관측 계획을 위한 참고 정보이며, 실시간 관측값이 아니에요.</p>
    </div>
  </>
}
