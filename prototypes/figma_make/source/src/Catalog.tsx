import { useState } from 'react'
import { asset, categories, demoTime, matchesObject, moonPhase, objects, outlook, position } from './astronomy'
import type { Category, Celestial, Weather } from './astronomy'
import { EmptyState, ObjectArt, PageHeading, Ruler, SearchBox } from './components'
import Icon from './icons'
import { ConstellationArt } from './SkyGraphic'

function Favorite({ object, active, onClick }: { object: Celestial; active: boolean; onClick: () => void }) {
  return <button className="icon-button favorite" aria-label={`${object.name} 즐겨찾기`} aria-pressed={active} onClick={onClick}><Icon name="star" size={21} /></button>
}

export default function Catalog({ query, onQuery, category, onCategory, favorites, onFavorite, offset, location, weather, onDetails }: {
  query: string; onQuery: (value: string) => void; category: Category; onCategory: (value: Category) => void; favorites: string[];
  onFavorite: (object: Celestial) => void; offset: number; location: number; weather: Weather; onDetails: (object: Celestial) => void;
}) {
  const filtered = objects.filter(o => matchesObject(o, query) && (category === '전체' || category === o.category || category === '즐겨찾기' && favorites.includes(o.id)))
  return <div className="shell-width page-content catalog-page">
    <PageHeading title="천체 도감" description="별과 행성, 그 너머의 천체를 찾아보세요." />
    <SearchBox value={query} onChange={onQuery} label="한글, 영문, 번호 검색" />
    <div className="filters" role="group" aria-label="천체 분류">{categories.map(item => <button key={item} aria-pressed={item === category} onClick={() => onCategory(item)}>{item}</button>)}</div>
    <div className="catalog-heading"><span role="status">천체 {filtered.length}개</span><span>관측 전망 · {demoTime(offset).time}</span></div>
    {filtered.length ? <div className="catalog-list">{filtered.map(object => {
      const p = position(object, offset, location), forecast = outlook(object, weather, p.alt)
      return <div className="catalog-row" key={object.id}>
        <button className="catalog-object" onClick={() => onDetails(object)}><ObjectArt object={object} /><span className="catalog-name"><strong>{object.name}</strong><small><span lang="en">{object.english}</span> · {object.code}</small></span><span className="catalog-outlook"><strong>{forecast.label}</strong><small>고도 {p.alt}°</small></span></button>
        <Favorite object={object} active={favorites.includes(object.id)} onClick={() => onFavorite(object)} />
      </div>
    })}</div> : <EmptyState icon={category === '즐겨찾기' ? 'star' : 'search'} title={category === '즐겨찾기' && !query ? '즐겨찾기가 비어 있어요' : '검색 결과가 없어요'} description={query ? `‘${query}’에 맞는 천체를 찾지 못했어요.` : '다른 분류를 선택하거나 천체 옆의 별을 눌러 추가하세요.'}><button className="button button-secondary" onClick={() => { onQuery(''); onCategory('전체') }}>검색과 필터 지우기</button></EmptyState>}
  </div>
}

const phaseMarks: [number,string][] = [[6,'6일'],[8,'8일'],[10,'10일'],[12,'12일']]

function MoonArt({ day, onDay }: { day: number; onDay: (value: number) => void }) {
  const phase = moonPhase(day), terminator = phase.light - 50
  return <div className="moon-art">
    <div className="moon-phase-disc"><img src={asset('moon')} alt={`${phase.name}, 달 표면의 밝은 부분 ${phase.light}%`} /><svg viewBox="0 0 100 100" aria-hidden="true"><path d={`M50 0 A50 50 0 0 0 50 100 A${terminator} 50 0 0 1 50 0Z`} /></svg></div>
    <div className="moon-phase-title"><strong>{phase.name}</strong><span>조명 {phase.light}%</span></div>
    <div className="moon-ruler"><div className="moon-date-row"><button className="icon-button" aria-label="이전 날짜" disabled={day === 6} onClick={() => onDay(day - 1)}><Icon name="back" /></button><strong>3월 {day}일</strong><button className="icon-button" aria-label="다음 날짜" disabled={day === 12} onClick={() => onDay(day + 1)}><Icon name="arrow" /></button></div><Ruler value={day} onChange={onDay} min={6} max={12} step={1} marks={phaseMarks} now={8} label="달 위상 날짜 이동" valueText={`3월 ${day}일, 조명 ${phase.light}%`} /></div>
  </div>
}

export function Detail({ object, offset, location, weather, favorite, onFavorite, onBack, onSky, onAr }: {
  object: Celestial; offset: number; location: number; weather: Weather; favorite: boolean;
  onFavorite: () => void; onBack: () => void; onSky: () => void; onAr: () => void;
}) {
  const instant = demoTime(offset), p = position(object, offset, location), view = outlook(object, weather, p.alt)
  const [day, setDay] = useState(Math.min(12, instant.day))
  const phase = moonPhase(day)
  return <div className="shell-width page-content detail-page">
    <button className="text-button back-button" onClick={onBack}><Icon name="back" size={19} />이전 화면</button>
    <div className="detail-heading"><div><span className="feature-kicker">{object.kind}</span><h1>{object.name}</h1><p lang="en">{object.english} · {object.code}</p></div><Favorite object={object} active={favorite} onClick={onFavorite} /></div>
    <div className="detail-layout">
      <div className="detail-visual">
        {object.id === 'moon' ? <MoonArt day={day} onDay={setDay} /> : object.id === 'orion' ? <ConstellationArt /> : <ObjectArt object={object} />}
        <p className="image-note">{object.id === 'orion' ? '오리온자리의 주요 별을 이은 그림' : '도감 이미지 · 실제 맨눈 크기와 달라요'}</p>
      </div>
      <section className="detail-observing" aria-label="오늘 관측 정보">
        <div className="section-heading"><h2>오늘의 관측</h2><span className="quiet">{instant.time} KST 기준</span></div>
        <dl className="metric-pair"><div><dt>방위</dt><dd>{p.direction} {p.az}°</dd></div><div><dt>고도</dt><dd>{p.alt}°</dd></div></dl>
        <div className="detail-forecast"><span className="feature-kicker">맨눈 관측 전망</span><h3>{view.label}</h3><p>{view.reason}</p></div>
        <dl className="data-rows"><div><dt>추천 관측 시간</dt><dd>{object.window}</dd></div>{object.id === 'moon' && <><div><dt>조명 비율 · 3월 {day}일</dt><dd>{phase.light}%</dd></div><div><dt>월출</dt><dd>{phase.rise}</dd></div><div><dt>월몰</dt><dd>다음 날 {phase.set}</dd></div></>}</dl>
        <div className="detail-actions"><button className="button button-primary" onClick={onSky}><Icon name="globe" size={18} />하늘 지도에서 보기</button><button className="button button-secondary" onClick={onAr}><Icon name="camera" size={18} />AR로 찾기</button></div>
      </section>
    </div>
    <section className="detail-more"><h2>{object.name} 알아보기</h2><p>{object.description}</p><details><summary>자세히<Icon name="down" size={17} /></summary><dl className="data-rows">{object.facts.map(([title, val]) => <div key={title}><dt>{title}</dt><dd>{val}</dd></div>)}</dl></details></section>
  </div>
}
