import { useEffect, useMemo, useState } from 'react'
import { asset, categories, demoTime, descriptionFor, matchesObject, moonPhase, objects, outlook, position, profileFor } from './astronomy'
import type { Category, Celestial, Weather } from './astronomy'
import { EmptyState, ObjectArt, PageHeading, Ruler, SearchBox } from './components'
import Icon from './icons'
import { ConstellationArt } from './SkyGraphic'
import { sortByObservability } from './recommendation'

type CatalogSort = 'recommended' | 'name' | 'magnitude' | 'category'
const originalOrder = new Map(objects.map((object, index) => [object.id, index]))
const featuredIds = new Set(objects.slice(0, 6).map(object => object.id))
const categoryOrder: Record<Celestial['category'], number> = { '태양계': 0, '별': 1, '별자리': 2, '심원천체': 3 }
const sortObjects = (list: Celestial[], sort: CatalogSort) => [...list].sort((a, b) => {
  if (sort === 'name') return a.name.localeCompare(b.name, 'ko-KR') || (originalOrder.get(a.id) ?? 0) - (originalOrder.get(b.id) ?? 0)
  if (sort === 'category') return categoryOrder[a.category] - categoryOrder[b.category] || a.name.localeCompare(b.name, 'ko-KR')
  if (sort === 'magnitude') {
    const aMagnitude = a.visualMagnitude, bMagnitude = b.visualMagnitude
    if (aMagnitude == null) return bMagnitude == null ? (originalOrder.get(a.id) ?? 0) - (originalOrder.get(b.id) ?? 0) : 1
    if (bMagnitude == null) return -1
    return aMagnitude - bMagnitude || (originalOrder.get(a.id) ?? 0) - (originalOrder.get(b.id) ?? 0)
  }
  const aGroup = featuredIds.has(a.id) ? 0 : a.primary ? 1 : 2
  const bGroup = featuredIds.has(b.id) ? 0 : b.primary ? 1 : 2
  return aGroup - bGroup || (originalOrder.get(a.id) ?? 0) - (originalOrder.get(b.id) ?? 0)
})

function Favorite({ object, active, onClick }: { object: Celestial; active: boolean; onClick: () => void }) {
  return <button className="icon-button favorite" aria-label={`${object.name} 즐겨찾기`} aria-pressed={active} onClick={onClick}><Icon name="star" size={21} /></button>
}

export default function Catalog({ query, onQuery, category, onCategory, favorites, onFavorite, offset, location, weather, onDetails }: {
  query: string; onQuery: (value: string) => void; category: Category; onCategory: (value: Category) => void; favorites: string[];
  onFavorite: (object: Celestial) => void; offset: number; location: number; weather: Weather; onDetails: (object: Celestial) => void;
}) {
  const [visibleCount, setVisibleCount] = useState(60)
  const [sort, setSort] = useState<CatalogSort>('category')
  useEffect(() => setVisibleCount(60), [query, category, sort])
  const filtered = useMemo(() => objects.filter(o => matchesObject(o, query) && (category === '전체' || category === o.category || category === '즐겨찾기' && favorites.includes(o.id))), [query, category, favorites])
  const sorted = useMemo(() => sort === 'recommended'
    ? sortByObservability(filtered, offset, location, weather)
    : sortObjects(filtered, sort), [filtered, sort, offset, location, weather])
  const visible = sorted.slice(0, visibleCount)
  return <div className="shell-width page-content catalog-page">
    <PageHeading title="천체 도감" description="별과 행성, 그 너머의 천체를 찾아보세요." />
    <SearchBox value={query} onChange={onQuery} label="한글, 영문, 번호 검색" />
    <div className="filters" role="group" aria-label="천체 분류">{categories.map(item => <button key={item} aria-pressed={item === category} onClick={() => onCategory(item)}>{item}</button>)}</div>
    <div className="catalog-heading"><span role="status">천체 {filtered.length}개 <small>· 관측 전망 {demoTime(offset).time}</small></span><label className="catalog-sort"><span>정렬</span><select value={sort} onChange={event => setSort(event.target.value as CatalogSort)} aria-label="천체 정렬 기준"><option value="category">분류순</option><option value="recommended">추천순</option><option value="name">가나다순</option><option value="magnitude">겉보기 밝기순</option></select></label></div>
    {sort === 'recommended' && <p className="catalog-sort-note">현재 고도·밝기·도심 관측 난이도로 정렬해요. 지금 관측하기 어려운 천체는 뒤에 표시해요.</p>}
    {sort === 'magnitude' && <p className="catalog-sort-note">작은 등급 숫자부터 표시해요. 심원천체는 총등급 기준이라 도심 육안 관측성과 다를 수 있어요.</p>}
    {filtered.length ? <><div className="catalog-list">{visible.map(object => {
      const p = position(object, offset, location), forecast = outlook(object, weather, p.alt)
      return <div className="catalog-row" key={object.id}>
        <button className="catalog-object" onClick={() => onDetails(object)}><ObjectArt object={object} /><span className="catalog-name"><strong>{object.name}</strong><small><span lang="en">{object.english}</span> · {object.code}</small></span><span className="catalog-outlook"><strong>{forecast.label}</strong><small>고도 {Math.round(p.alt)}°</small></span></button>
        <Favorite object={object} active={favorites.includes(object.id)} onClick={() => onFavorite(object)} />
      </div>
    })}</div>{visibleCount < filtered.length && <button className="button button-secondary catalog-more" onClick={() => setVisibleCount(count => count + 60)}>더 보기 · {Math.min(visibleCount, filtered.length)} / {filtered.length}</button>}</> : <EmptyState icon={category === '즐겨찾기' ? 'star' : 'search'} title={category === '즐겨찾기' && !query ? '즐겨찾기가 비어 있어요' : '검색 결과가 없어요'} description={query ? `‘${query}’에 맞는 천체를 찾지 못했어요.` : '다른 분류를 선택하거나 천체 옆의 별을 눌러 추가하세요.'}><button className="button button-secondary" onClick={() => { onQuery(''); onCategory('전체') }}>검색과 필터 지우기</button></EmptyState>}
  </div>
}

const phaseMarks: [number,string][] = [[-7,'7일 전'],[0,'오늘'],[7,'7일 후']]

function MoonArt({ phase, dayOffset, onDay }: { phase: NonNullable<ReturnType<typeof moonPhase>>; dayOffset: number; onDay: (value: number) => void }) {
  const terminator = Math.max(0.01, Math.abs(phase.light - 50))
  const waning = phase.phaseAngle > 180
  return <div className="moon-art">
    <div className="moon-phase-disc"><img src={asset('moon')} alt={`${phase.name}, 달 표면의 밝은 부분 ${phase.light}%`} /><svg viewBox="0 0 100 100" aria-hidden="true"><g transform={waning ? 'translate(100 0) scale(-1 1)' : undefined}><path d={`M50 0 A50 50 0 0 0 50 100 A${terminator} 50 0 0 ${phase.light >= 50 ? 1 : 0} 50 0Z`} /></g></svg></div>
    <div className="moon-phase-title"><strong>{phase.name}</strong><span>조명 {phase.light}%</span></div>
    <div className="moon-ruler"><div className="moon-date-row"><button className="icon-button" aria-label="이전 날짜" disabled={dayOffset <= -7} onClick={() => onDay(dayOffset - 1)}><Icon name="back" /></button><div className="moon-date-heading"><strong>{phase.dateLabel}</strong><button className="moon-today" aria-label="현재 날짜로 돌아가기" disabled={dayOffset === 0} onClick={() => onDay(0)}><Icon name="refresh" size={14} />오늘로</button></div><button className="icon-button" aria-label="다음 날짜" disabled={dayOffset >= 7} onClick={() => onDay(dayOffset + 1)}><Icon name="arrow" /></button></div><Ruler value={dayOffset} onChange={onDay} min={-7} max={7} step={1} marks={phaseMarks} now={0} label="달 위상 날짜 이동" valueText={`${phase.dateLabel}, ${phase.name}, 조명 ${phase.light}%`} /></div>
  </div>
}

export function Detail({ object, offset, location, weather, favorite, onFavorite, onBack, onSky, onAr }: {
  object: Celestial; offset: number; location: number; weather: Weather; favorite: boolean;
  onFavorite: () => void; onBack: () => void; onSky: () => void; onAr: () => void;
}) {
  const [now, setNow] = useState(() => Date.now())
  const [dayOffset, setDayOffset] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => setDayOffset(0), [object.id])
  const instant = demoTime(offset), p = position(object, offset, location), view = outlook(object, weather, p.alt)
  const moonDate = new Date(now + offset * 60_000 + dayOffset * 24 * 60 * 60_000)
  const phase = object.id === 'moon' ? moonPhase(moonDate, location) : null
  const profile = profileFor(object, new Date(now + offset * 60_000))
  return <div className="shell-width page-content detail-page">
    <button className="text-button back-button" onClick={onBack}><Icon name="back" size={19} />이전 화면</button>
    <div className="detail-heading"><div><span className="feature-kicker">{object.kind}</span><h1>{object.name}</h1><p lang="en">{object.english} · {object.code}</p></div><Favorite object={object} active={favorite} onClick={onFavorite} /></div>
    <div className="detail-layout">
      <div className="detail-visual">
        {object.id === 'moon' && phase ? <MoonArt phase={phase} dayOffset={dayOffset} onDay={setDayOffset} /> : object.category === '별자리' ? <ConstellationArt code={object.code} name={object.name} /> : <ObjectArt object={object} />}
        <p className="image-note">{object.category === '별자리' ? '별자리 선 데이터로 그린 대표 연결도' : object.artGenerated ? '참고용 시각 자료 · 실제 천체 관측 사진이 아닙니다' : '도감 이미지 · 실제 맨눈 크기와 달라요'}</p>
      </div>
      <section className="detail-observing" aria-label="오늘 관측 정보">
        <div className="section-heading"><h2>{object.regionCenter ? '별자리 중심 참고 방향' : '오늘의 관측'}</h2><span className="quiet">{instant.time} KST 기준</span></div>
        <dl className="metric-pair"><div><dt>{object.regionCenter ? '대표 방위' : '방위'}</dt><dd>{p.direction} {Math.round(p.az)}°</dd></div><div><dt>{object.regionCenter ? '대표 고도' : '고도'}</dt><dd>{Math.round(p.alt)}°</dd></div></dl>
        <div className="detail-forecast"><span className="feature-kicker">맨눈 관측 전망</span><h3>{view.label}</h3><p>{view.reason}</p></div>
        <dl className="data-rows"><div><dt>{object.window === '시각별 위치 계산' ? '위치 기준' : object.regionCenter ? '대표점 기준' : '추천 관측 시간'}</dt><dd>{object.window}</dd></div>{object.id === 'moon' && phase && <><div><dt>조명 비율 · {phase.dateShort}</dt><dd>{phase.light}% · {phase.name}</dd></div><div><dt>월출 · {phase.dateShort}</dt><dd>{phase.rise}</dd></div><div><dt>월몰 · {phase.dateShort}</dt><dd>{phase.set}</dd></div></>}</dl>
        {object.id === 'sun' ? <p className="detail-forecast" role="note">태양을 맨눈이나 일반 광학기기로 직접 보지 마세요. 이 도감은 태양 관측용으로 설계된 필터를 대신하지 않습니다.</p> : <div className="detail-actions"><button className="button button-primary" onClick={onSky}><Icon name="globe" size={18} />하늘 지도에서 보기</button><button className="button button-secondary" onClick={onAr}><Icon name="camera" size={18} />AR로 찾기</button></div>}
      </section>
    </div>
    <section className="detail-more"><h2>{object.name} 알아보기</h2><p>{descriptionFor(object)}</p><h3 className="profile-heading">기본 프로필</h3><dl className="profile-grid">{profile.map(([title, value]) => <div className="profile-item" key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>{object.category === '태양계' && <p className="profile-note">지구와 천체 사이의 거리와 겉보기 등급은 선택한 시각 기준으로 계산합니다. 행성·달은 태양빛을 반사하므로 별의 절대등급과 같은 방식으로 비교할 수 없습니다.</p>}{object.category === '별' && <p className="profile-note">겉보기 등급은 지구에서 관측한 밝기입니다. 절대등급은 별을 10파섹 거리에 놓았다고 가정한 밝기이며 성간 먼지의 영향은 보정하지 않았습니다.</p>}{object.category === '별자리' && <p className="profile-note">별자리는 하늘의 위치를 구분하는 영역입니다. 별자리 그림의 별은 실제로 한곳에 모여 있거나 서로 같은 거리에 있는 천체가 아닙니다.</p>}{object.category === '심원천체' && <p className="profile-note">심원천체의 총등급은 빛을 한 점으로 모았을 때의 값입니다. 빛이 넓은 면적에 퍼지는 천체는 같은 등급이어도 맨눈으로 더 어둡게 보일 수 있습니다.</p>}<details><summary>측정값과 자료 출처<Icon name="down" size={17} /></summary><dl className="data-rows">{object.facts.map(([title, val]) => <div className={/(출처|자료)/.test(title) ? 'source-row' : undefined} key={title}><dt>{title}</dt><dd>{/^https?:\/\//.test(val) ? <a href={val} target="_blank" rel="noreferrer">{val.includes('science.nasa.gov') ? 'NASA Science 원문 보기' : '자료 원문 보기'}</a> : val}</dd></div>)}</dl></details></section>
  </div>
}
