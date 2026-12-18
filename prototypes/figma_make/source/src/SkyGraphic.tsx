import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent } from 'react'
import { angleDelta, asset, chartFrame, clamp, constellationSegments, constellationStars, demoTime, directionFor, observerLocationKey, objects, position, skyObjectsFor, starAtlas, starPoint, wrap } from './astronomy'
import type { Celestial, Layers } from './astronomy'
import Icon from './icons'

export type View = { az: number; alt: number; zoom: number }
export type Correction = { x: number; y: number }
export type CameraView = { az: number; alt: number; roll?: number }
export const homeView: View = { az: 124, alt: 43, zoom: 1 }
export const defaultView: View = { az: 137, alt: 34, zoom: 1 }
type Point = { x: number; y: number }
type CameraPoint = Point & { depth: number }
const chartPoint = (az: number, alt: number, view: View): Point => ({ x: 50 + angleDelta(az, view.az) * view.zoom / 1.52, y: 50 + (view.alt - alt) * view.zoom / .93 })
const onstage = ({ x, y }: Point) => x > 5 && x < 95 && y > 8 && y < 89
const polygon = (pts: Point[]) => pts.map(p => `${p.x},${p.y}`).join(' ')
const trailSegments = (points: Point[]) => {
  const segments: Point[][] = []
  let segment: Point[] = []
  for (const point of points) {
    const previous = segment[segment.length - 1]
    if (previous && Math.abs(point.x - previous.x) > 60) {
      if (segment.length > 1) segments.push(segment)
      segment = []
    }
    segment.push(point)
  }
  if (segment.length > 1) segments.push(segment)
  return segments.map(polygon)
}
const constellationCatalog = objects.filter(object => object.regionCenter)
const magLimit = { city: 2.8, suburb: 4.3, dark: 5.6 }
const pointLimit = { city: 130, suburb: 300, dark: 600 }
const candidateLimit = { city: 1040, suburb: 2400, dark: 4800 }
const starStyle = (magnitude: number) => ({ size: clamp(2.5 - Math.max(0, magnitude) * .22, .75, 2.8), alpha: clamp(.86 - Math.max(0, magnitude) * .085, .22, .86) })
const defaultConstellationCodes = ['Ori', 'Tau']
const constellationCodesFor = (selected: Celestial | null, variant: 'home' | 'map' | 'dome' | 'ar') =>
  selected?.category === '별자리' ? [selected.code] : variant === 'home' || variant === 'ar' ? ['Ori'] : defaultConstellationCodes
const constellationLineData = (positions: ReturnType<typeof starPoint>[], codes: string[]) => constellationSegments
  .filter(([, , code]) => codes.includes(code))
  .map(([a, b, code]) => ({ a: positions[a], b: positions[b], code }))
  .filter(line => line.a.alt > 0 || line.b.alt > 0)

export function Marker({ object, point, active, onClick, onMiss, named = true, camera = false }: {
  object: Celestial; point: Point; active: boolean; onClick: () => void; onMiss?: () => void; named?: boolean; camera?: boolean;
}) {
  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (event.detail > 0 && onMiss) {
      const rect = event.currentTarget.querySelector('.marker-ring')?.getBoundingClientRect()
      const onVisibleMarker = rect && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom
      if (!onVisibleMarker) { event.stopPropagation(); onMiss(); return }
    }
    onClick()
  }
  return <button className={`celestial-marker marker-${object.id} ${camera ? 'camera-marker' : ''}`} data-side={point.x > 70 ? 'left' : 'right'} aria-label={object.name} aria-pressed={active} onClick={handleClick} style={{ left: `${point.x}%`, top: `${point.y}%` }}>
    <span className="marker-ring"><span className="marker-dot" /></span>
    {(named || active) && <span className="marker-label">{object.name}</span>}
  </button>
}

function useViewGesture(view: View, onView?: (view: View) => void) {
  const pointers = useRef(new Map<number, Point>())
  const moved = useRef(false)
  const distance = (p: Point[]) => p.length === 2 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0
  const center = (p: Point[]) => ({ x: p.reduce((a, b) => a + b.x, 0) / p.length, y: p.reduce((a, b) => a + b.y, 0) / p.length })
  const end = (event: PointerEvent<HTMLDivElement>) => { pointers.current.delete(event.pointerId) }
  return {
    moved,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (!onView || (event.target as Element).closest('button') || pointers.current.size >= 2) return
      event.currentTarget.setPointerCapture(event.pointerId)
      moved.current = false
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (!onView || !pointers.current.has(event.pointerId)) return
      const before = [...pointers.current.values()]
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      const after = [...pointers.current.values()], a = center(before), b = center(after)
      if (Math.hypot(b.x - a.x, b.y - a.y) > 3) moved.current = true
      const zoom = distance(before) > 0 ? clamp(view.zoom * distance(after) / distance(before), .7, 3.5) : view.zoom
      onView({ az: wrap(view.az - (b.x - a.x) * 152 / event.currentTarget.clientWidth / view.zoom), alt: clamp(view.alt + (b.y - a.y) * 93 / event.currentTarget.clientHeight / view.zoom, 0, 85), zoom })
    },
    onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end,
  }
}

export function StarChart({ variant, view, offset, location, selected, layers, onPick, onView }: {
  variant: 'home' | 'map'; view: View; offset: number; location: number; selected: Celestial | null;
  layers: Layers; onPick: (object: Celestial | null) => void; onView?: (view: View) => void;
}) {
  const [activeTrailMinute, setActiveTrailMinute] = useState<number | null>(null)
  const { moved: gestureMoved, ...gesture } = useViewGesture(view, onView)
  const density = variant === 'home' ? 'city' : layers.density
  const minuteKey = Math.floor(Date.now() / 60_000)
  const observerKey = observerLocationKey()
  const frame = useMemo(() => chartFrame(offset, location), [offset, location, minuteKey, observerKey])
  const candidateStars = useMemo(() => {
    const result: { az: number; alt: number; magnitude: number }[] = []
    const candidateCount = Math.min(starAtlas.length, candidateLimit[density])
    for (let index = 0; index < candidateCount; index++) {
      const star = starAtlas[index]
      if (star[2] === null || star[2] > magLimit[density]) break
      const direction = starPoint(star, frame)
      if (direction.alt > 0) result.push({ ...direction, magnitude: star[2] })
    }
    return result
  }, [density, frame])
  const constellationPositions = useMemo(() => constellationStars.map(star => starPoint(star, frame, true)), [frame])
  const constellationLines = (variant === 'home' || layers.lines)
    ? constellationLineData(constellationPositions, constellationCodesFor(selected, variant))
    : []
  const lineStars = [...new Set(constellationLines.flatMap(line => [line.a, line.b]))].filter(star => star.alt > 0)
  const plotted = candidateStars.flatMap(star => {
    // The line endpoints come from Hipparcos; avoid drawing a second atlas point for the same star.
    if (lineStars.some(endpoint => Math.abs(endpoint.alt - star.alt) < .03 && Math.abs(angleDelta(endpoint.az, star.az)) * Math.cos(star.alt * Math.PI / 180) < .03)) return []
    const point = chartPoint(star.az, star.alt, view)
    return onstage(point) ? [{ ...point, ...starStyle(star.magnitude) }] : []
  }).slice(0, pointLimit[density])
  const trailData = useMemo(() => {
    if (!selected) return { samples: [] as { minutes: number; az: number; alt: number }[], hourly: [] as { minutes: number; az: number; alt: number }[] }
    const searchStart = offset - 24 * 60, searchEnd = offset + 24 * 60, step = 15
    const raw = Array.from({ length: Math.floor((searchEnd - searchStart) / step) + 1 }, (_, index) => {
      const minutes = searchStart + index * step
      return { minutes, ...position(selected, minutes, location) }
    })
    const intervals: [number, number][] = []
    let rise: number | null = raw[0].alt > 0 ? searchStart : null
    for (let index = 1; index < raw.length; index++) {
      const before = raw[index - 1], after = raw[index]
      if (before.alt <= 0 && after.alt > 0) {
        rise = before.minutes + (0 - before.alt) / (after.alt - before.alt) * (after.minutes - before.minutes)
      } else if (before.alt > 0 && after.alt <= 0 && rise !== null) {
        const set = before.minutes + (0 - before.alt) / (after.alt - before.alt) * (after.minutes - before.minutes)
        intervals.push([rise, set]); rise = null
      }
    }
    if (rise !== null) intervals.push([rise, searchEnd])
    if (!intervals.length) return { samples: [] as { minutes: number; az: number; alt: number }[], hourly: [] as { minutes: number; az: number; alt: number }[] }
    let [start, end] = intervals.find(([from, to]) => from <= offset && offset <= to)
      ?? intervals.find(([from]) => from > offset)
      ?? intervals[intervals.length - 1]
    // A circumpolar object has no rise or set; show one full daily arc instead.
    if (start === searchStart && end === searchEnd) { start = offset - 12 * 60; end = offset + 12 * 60 }
    const now = Date.now(), kstOffset = 9 * 60 * 60 * 1000, hourMs = 60 * 60 * 1000
    const hourlyOffsets: number[] = []
    let hour = Math.ceil((now + start * 60_000 + kstOffset) / hourMs) * hourMs - kstOffset
    while (hour < now + end * 60_000) {
      hourlyOffsets.push((hour - now) / 60_000)
      hour += hourMs
    }
    const sampleTimes = [...new Set([
      start, end, ...(offset >= start && offset <= end ? [offset] : []), ...hourlyOffsets,
      ...raw.filter(sample => sample.minutes > start && sample.minutes < end).map(sample => sample.minutes),
    ])].sort((a, b) => a - b)
    const samples = sampleTimes.map(minutes => ({ minutes, ...position(selected, minutes, location) }))
    return { samples, hourly: hourlyOffsets.map(minutes => samples.find(sample => sample.minutes === minutes)!).filter(Boolean) }
  }, [selected, variant, offset, location, minuteKey, observerKey])
  const mapTrail = trailData.samples.map(sample => ({ ...sample, point: chartPoint(sample.az, sample.alt, view) }))
  const pastTrail = trailSegments(mapTrail.filter(sample => sample.minutes <= offset).map(sample => sample.point))
  const futureTrail = trailSegments(mapTrail.filter(sample => sample.minutes >= offset).map(sample => sample.point))
  const hourlyTrail = trailData.hourly.map(sample => ({ ...sample, point: chartPoint(sample.az, sample.alt, view) }))
  const currentTrail = mapTrail.find(sample => sample.minutes === offset)
  const activeTrailSample = activeTrailMinute === null ? null : mapTrail.find(sample => sample.minutes === activeTrailMinute) ?? null
  const activeTrailTime = activeTrailMinute === null ? null : demoTime(activeTrailMinute)
  useEffect(() => setActiveTrailMinute(null), [selected?.id, offset, location, view.az, view.alt, view.zoom])
  const activateTrailMarker = (minute: number) => setActiveTrailMinute(minute)
  const activateTrailMarkerFromKey = (event: KeyboardEvent<SVGGElement>, minute: number) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    event.stopPropagation()
    activateTrailMarker(minute)
  }
  const horizonY = chartPoint(view.az, 0, view).y
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onView || event.target !== event.currentTarget) return
    const next: Record<string, View> = {
      ArrowRight: { ...view, az: wrap(view.az + 10) }, ArrowLeft: { ...view, az: wrap(view.az - 10) },
      ArrowUp: { ...view, alt: clamp(view.alt + 8, 0, 85) }, ArrowDown: { ...view, alt: clamp(view.alt - 8, 0, 85) },
      '+': { ...view, zoom: clamp(view.zoom + .2, .7, 3.5) }, '-': { ...view, zoom: clamp(view.zoom - .2, .7, 3.5) },
    }
    if (next[event.key]) { event.preventDefault(); onView(next[event.key]) }
  }
  return <div className={`stellar-field field-${variant}`} role="region" aria-label={variant === 'home' ? '드래그하거나 방향키를 눌러 360도 둘러보는 오늘 밤의 천체' : '이동 가능한 하늘 지도'} tabIndex={onView ? 0 : undefined} {...gesture} onClick={event => {
    if (gestureMoved.current) { gestureMoved.current = false; return }
    if (!(event.target as Element).closest('button, .chart-trail-marker-target')) onPick(null)
  }} onKeyDown={key}>
    <svg className="chart-lines" viewBox="0 0 100 100" preserveAspectRatio="none" role="group" aria-label="천체 이동 궤적과 시간별 위치">
      <path d="M-3 85 Q50 67 103 85 M-3 66 Q50 48 103 66 M-3 43 Q50 28 103 43" className="chart-grid" />
      <path d="M18 -4 Q27 41 21 89 M50 -4 V89 M82 -4 Q73 41 79 89" className="chart-grid chart-meridians" />
      {horizonY >= 0 && horizonY <= 100 && <><line x1="0" x2="100" y1={horizonY} y2={horizonY} className="chart-horizon" /><text x="3" y={Math.max(3, horizonY - 1.6)} className="chart-horizon-label">지평선 · 0°</text></>}
      {constellationLines.map(({ a, b, code }, index) => {
        const pa = chartPoint(a.az, a.alt, view), pb = chartPoint(b.az, b.alt, view)
        if (Math.abs(angleDelta(a.az, b.az)) > 40 || (pa.x < -10 && pb.x < -10) || (pa.x > 110 && pb.x > 110)) return null
        return <line key={`${code}-${index}`} x1={pa.x} x2={pb.x} y1={pa.y} y2={pb.y} className="chart-constellation" />
      })}
      {pastTrail.map((points, index) => <polyline key={`past-${index}`} points={points} className="chart-trail chart-trail-past" />)}
      {futureTrail.map((points, index) => <polyline key={`future-${index}`} points={points} className="chart-trail chart-trail-future" />)}
      {hourlyTrail.filter(sample => onstage(sample.point)).map(sample => {
        const time = demoTime(sample.minutes)
        return <g key={`hour-${sample.minutes}`} className="chart-trail-marker-target" role="button" tabIndex={0} aria-label={`${time.date} ${time.time} 천체 위치`} aria-pressed={activeTrailMinute === sample.minutes} onClick={event => { event.stopPropagation(); activateTrailMarker(sample.minutes) }} onKeyDown={event => activateTrailMarkerFromKey(event, sample.minutes)}>
          <circle cx={sample.point.x} cy={sample.point.y} r="4.5" className="chart-trail-hit-area" />
          <circle cx={sample.point.x} cy={sample.point.y} r="1.15" className="chart-trail-hour"><title>{time.date} {time.time}</title></circle>
        </g>
      })}
      {currentTrail && onstage(currentTrail.point) && <g className="chart-trail-marker-target" role="button" tabIndex={0} aria-label={`${demoTime(offset).date} ${demoTime(offset).time} 현재 천체 위치`} aria-pressed={activeTrailMinute === offset} onClick={event => { event.stopPropagation(); activateTrailMarker(offset) }} onKeyDown={event => activateTrailMarkerFromKey(event, offset)}>
        <circle cx={currentTrail.point.x} cy={currentTrail.point.y} r="5" className="chart-trail-hit-area" />
        <circle cx={currentTrail.point.x} cy={currentTrail.point.y} r="1.7" className="chart-trail-now" />
      </g>}
    </svg>
    {activeTrailSample && activeTrailTime && onstage(activeTrailSample.point) && <div className="chart-trail-tooltip" style={{ left: `${clamp(activeTrailSample.point.x, 8, 92)}%`, top: `${clamp(activeTrailSample.point.y, 12, 88)}%` }} role="status"><strong>{activeTrailTime.time}</strong><small>{activeTrailTime.date}</small></div>}
    {plotted.map((p, i) => onstage(p) && <i key={i} className="field-star" style={{ left: `${p.x}%`, top: `${p.y}%`, opacity: p.alpha, width: p.size, height: p.size }} />)}
    {lineStars.map((star, index) => { const point = chartPoint(star.az, star.alt, view); return onstage(point) && <i key={`line-star-${index}`} className="field-star constellation-star" style={{ left: `${point.x}%`, top: `${point.y}%` }} /> })}
    {constellationCodesFor(selected, variant).map(code => {
      const object = constellationCatalog.find(item => item.code === code)
      if (!object || (variant !== 'home' && !layers.labels && selected?.code !== code)) return null
      const center = position(object, offset, location)
      const label = chartPoint(center.az, center.alt, view)
      return onstage(label) && <span className="constellation-name" key={code} style={{ left: `${label.x}%`, top: `${label.y}%` }}>{object.name}</span>
    })}
    {skyObjectsFor(selected).map(object => {
      const p = object.category === '별' && object.raHours !== undefined && object.decDegrees !== undefined
        ? starPoint([object.raHours * 15, object.decDegrees, object.visualMagnitude ?? null, object.coordinateEpoch ?? 2000, object.properMotionRaCosDecMasPerYear ?? null, object.properMotionDecMasPerYear ?? null], frame)
        : position(object, offset, location)
      const point = chartPoint(p.az, p.alt, view)
      const named = object.id === selected?.id || (layers.labels && ['moon', 'jupiter', 'sirius', 'pleiades'].includes(object.id))
      return p.alt > 0 && onstage(point) && <Marker object={object} point={point} active={object.id === selected?.id} named={named} onClick={() => onPick(object)} onMiss={() => onPick(null)} key={object.id} />
    })}
    {variant === 'home' ? <div className="home-direction-scale" aria-hidden="true">{Array.from({ length: 9 }, (_, index) => {
      const offset = (index - 4) * 15
      const x = 50 + offset * view.zoom / 1.52
      if (x < 3 || x > 97) return null
      const az = wrap(view.az + offset)
      const major = index % 2 === 0
      return <span key={offset} className={`direction-tick ${major ? 'is-major' : ''} ${index === 4 ? 'is-center' : ''}`} style={{ left: `${x}%` }}>
        <i />{major && <b>{directionFor(az)} <small>{Math.round(az)}°</small></b>}
      </span>
    })}</div> : <div className="chart-directions" aria-hidden="true"><span>{directionFor(view.az - 45)}</span><span>{directionFor(view.az)} <b>{Math.round(view.az)}°</b></span><span>{directionFor(view.az + 45)}</span></div>}
  </div>
}

const domePoint = (az: number, alt: number) => {
  const d = (90 - alt) * 42 / 90, a = az * Math.PI / 180
  return { x: 50 + Math.sin(a) * d, y: 50 - Math.cos(a) * d }
}

export function Dome({ offset, location, selected, layers, orientationAz, onFocus }: { offset: number; location: number; selected: Celestial | null; layers: Layers; orientationAz: number; onFocus: (view: View, object?: Celestial) => void }) {
  const minuteKey = Math.floor(Date.now() / 60_000)
  const observerKey = observerLocationKey()
  const frame = useMemo(() => chartFrame(offset, location), [offset, location, minuteKey, observerKey])
  const domePointLimit = { city: 90, suburb: 180, dark: 360 }[layers.density]
  const visibleStars = useMemo(() => {
    const result: { az: number; alt: number; magnitude: number }[] = []
    const candidateCount = Math.min(starAtlas.length, candidateLimit[layers.density])
    for (let index = 0; index < candidateCount && result.length < domePointLimit; index++) {
      const star = starAtlas[index]
      if (star[2] !== null && star[2] > magLimit[layers.density]) break
      const direction = starPoint(star, frame)
      if (direction.alt > 0) result.push({ ...direction, magnitude: star[2] ?? magLimit[layers.density] })
    }
    return result
  }, [domePointLimit, frame, layers.density])
  const constellationPositions = useMemo(() => constellationStars.map(star => starPoint(star, frame, true)), [frame])
  const lines = layers.lines ? constellationLineData(constellationPositions, constellationCodesFor(selected, 'dome')) : []
  return <div className="dome" aria-label="천구 전체 보기">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g transform={`rotate(${-orientationAz} 50 50)`}>
      <circle cx="50" cy="50" r="42" className="dome-horizon" />
      {[14,28].map(r => <circle key={r} cx="50" cy="50" r={r} className="dome-grid-line" />)}
      <path d="M8 50H92 M50 8V92" className="dome-grid-line" />
      {Array.from({length: 36}, (_, i) => { const out = domePoint(i*10, 0), end = domePoint(i*10, i%3 === 0 ? 5 : 2.5); return <line key={i} x1={out.x} y1={out.y} x2={end.x} y2={end.y} className="dome-tick" /> })}
      {visibleStars.map((star, index) => { const point = domePoint(star.az, star.alt), style = starStyle(star.magnitude); return <circle key={index} cx={point.x} cy={point.y} r={style.size / 5} fill="currentColor" opacity={style.alpha} /> })}
      {lines.map(({ a, b, code }, index) => {
        if (a.alt <= 0 || b.alt <= 0 || Math.abs(angleDelta(a.az, b.az)) > 40) return null
        const pa = domePoint(a.az, a.alt), pb = domePoint(b.az, b.alt)
        return <line key={`${code}-${index}`} x1={pa.x} x2={pb.x} y1={pa.y} y2={pb.y} className="chart-constellation" />
      })}
      <text x="50" y="5" className="dome-north">북</text><text x="95" y="51">동</text><text x="50" y="97">남</text><text x="5" y="51">서</text><text x="50" y="47" className="zenith">천정</text>
      </g>
    </svg>
    <button className="dome-surface" aria-label="천정 방향의 하늘 지도로 확대" onClick={e => {
      if (e.detail === 0) { onFocus({ az: 0, alt: 85, zoom: 1.55 }); return }
      const box = e.currentTarget.getBoundingClientRect(), x = (e.clientX - box.left) / box.width - .5, y = (e.clientY - box.top) / box.height - .5
      onFocus({ az: wrap(Math.atan2(x, -y) * 180 / Math.PI + orientationAz), alt: clamp(90 - Math.hypot(x,y) / .42 * 90, 5, 85), zoom: 1.45 })
    }} />
    {skyObjectsFor(selected).map(object => {
      const p = position(object, offset, location)
      return p.alt > 0 && <Marker object={object} key={object.id} point={domePoint(wrap(p.az - orientationAz),p.alt)} active={object.id === selected?.id} named={!selected} onClick={() => onFocus({ az: p.az, alt: p.alt, zoom: 1.45 }, object)} />
    })}
  </div>
}

export function CameraScene({ selected, showTarget = true, offset, location, heading, correction, path, layers, onHeading, onPick }: {
  selected: Celestial | null; showTarget?: boolean; offset: number; location: number; heading: CameraView | null; correction: Correction; path: boolean; layers: Layers;
  onHeading: (view: CameraView) => void; onPick: (object: Celestial) => void;
}) {
  const sceneRef = useRef<HTMLDivElement>(null)
  const [sceneSize, setSceneSize] = useState({ width: 0, height: 0 })
  const target = selected ?? objects[0]
  const current = position(target, offset, location)
  const camera = heading ?? { az: wrap(current.az - 49), alt: current.alt + 4, roll: 0 }
  const gesture = useViewGesture({ ...camera, zoom: 2 }, next => onHeading({ ...camera, az: next.az, alt: next.alt }))
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    const updateSize = () => setSceneSize({ width: scene.clientWidth, height: scene.clientHeight })
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(scene)
    return () => observer.disconnect()
  }, [])
  // Approximate the phone's wide camera lens from its long-axis field of view,
  // then derive the other axis from the live preview aspect ratio.
  const aspect = sceneSize.width > 0 && sceneSize.height > 0 ? sceneSize.width / sceneSize.height : 0.62
  const longAxisFov = 64 * Math.PI / 180
  const verticalFov = aspect <= 1 ? longAxisFov : 2 * Math.atan(Math.tan(longAxisFov / 2) / aspect)
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect)
  const project = (az: number, alt: number): CameraPoint => {
    const radians = Math.PI / 180
    const cameraAz = camera.az * radians, cameraAlt = camera.alt * radians
    const objectAz = az * radians, objectAlt = alt * radians
    const cameraRoll = (camera.roll ?? 0) * radians
    // East/North/Up world vector for the camera optical axis and celestial ray.
    const forward = [Math.cos(cameraAlt) * Math.sin(cameraAz), Math.cos(cameraAlt) * Math.cos(cameraAz), Math.sin(cameraAlt)]
    const levelRight = [Math.cos(cameraAz), -Math.sin(cameraAz), 0]
    const levelUp = [
      levelRight[1] * forward[2] - levelRight[2] * forward[1],
      levelRight[2] * forward[0] - levelRight[0] * forward[2],
      levelRight[0] * forward[1] - levelRight[1] * forward[0],
    ]
    // Rotate the camera's screen axes around its optical axis so device roll is
    // represented too; independent azimuth/elevation deltas cannot do this.
    const right = levelRight.map((value, index) => value * Math.cos(cameraRoll) + levelUp[index] * Math.sin(cameraRoll))
    const up = levelUp.map((value, index) => value * Math.cos(cameraRoll) - levelRight[index] * Math.sin(cameraRoll))
    const ray = [Math.cos(objectAlt) * Math.sin(objectAz), Math.cos(objectAlt) * Math.cos(objectAz), Math.sin(objectAlt)]
    const horizontal = ray[0] * right[0] + ray[1] * right[1] + ray[2] * right[2]
    const vertical = ray[0] * up[0] + ray[1] * up[1] + ray[2] * up[2]
    const depth = ray[0] * forward[0] + ray[1] * forward[1] + ray[2] * forward[2]
    const safeDepth = Math.max(depth, 0.015)
    return {
      x: 50 + 50 * horizontal / safeDepth / Math.tan(horizontalFov / 2) + correction.x,
      y: 50 - 50 * vertical / safeDepth / Math.tan(verticalFov / 2) + correction.y,
      depth,
    }
  }
  const projected = project(current.az, current.alt)
  const outside = Boolean(showTarget && selected && selected.id !== 'sun' && current.alt > 0 && (projected.depth <= 0 || !onstage(projected)))
  const horizontal = projected.x > 80 || projected.x < 20
  const cue = horizontal ? (projected.x > 80 ? '오른쪽' : '왼쪽') : (projected.y < 50 ? '위쪽' : '아래쪽')
  const yawDelta = angleDelta(camera.az, current.az)
  const guideDirection = current.alt <= 0 ? 'down' : projected.depth <= 0
    ? (Math.abs(yawDelta) < 25 ? 'back' : yawDelta > 0 ? 'right' : 'left')
    : Math.abs(projected.x - 50) >= Math.abs(projected.y - 50)
      ? projected.x > 50 ? 'right' : 'left'
      : projected.y > 50 ? 'down' : 'up'
  const guideArrow = ({ right: '→', left: '←', up: '↑', down: '↓', back: '↻' } as const)[guideDirection]
  const guideLabel = ({ right: '오른쪽', left: '왼쪽', up: '위쪽', down: '아래쪽', back: '뒤쪽' } as const)[guideDirection]
  const guideText = current.alt <= 0 ? '지평선 아래에 있어요' : projected.depth > 0 && Math.abs(projected.x - 50) < 8 && Math.abs(projected.y - 50) < 8
    ? '화면 중앙에 있어요' : guideDirection === 'back' ? '뒤쪽으로 돌아보세요' : `${guideLabel}으로 기기를 움직여 보세요`
  const trace = path && selected && selected.id !== 'sun' ? Array.from({ length: 25 }, (_, i) => i * 15 - 180).map(delta => {
    const t = offset + delta, p = position(selected, t, location)
    return { ...project(p.az, p.alt), t, delta, alt: p.alt }
  }).filter(p => p.alt > 0 && p.depth > 0) : []
  const minuteKey = Math.floor(Date.now() / 60_000)
  const observerKey = observerLocationKey()
  const frame = useMemo(() => chartFrame(offset, location), [offset, location, minuteKey, observerKey])
  const constellationPositions = useMemo(() => constellationStars.map(star => starPoint(star, frame, true)), [frame])
  const constellationLines = layers.arLines ? constellationLineData(constellationPositions, constellationCodesFor(selected, 'ar')) : []
  const selectedConstellation = selected?.category === '별자리' ? selected : null
  return <div ref={sceneRef} className="camera-scene" role="region" aria-label="청주 도심 배경의 AR 관측 화면" {...gesture}>
    <img className="camera-photo" src={asset('cheongju-ar')} alt="해가 진 청주를 재현한 아파트와 하늘" draggable="false" style={{ '--photo-x': `${50 - clamp(angleDelta(camera.az, current.az + 12) / 5, -8, 8)}%` } as CSSProperties} />
    <div className="camera-readout"><span>청주 도심 배경</span><span>{directionFor(camera.az)} {Math.round(camera.az)}° <i /> 기울기 {Math.round(camera.alt)}°</span></div>
    {showTarget && selected && <div className="ar-target-guide" role="status" data-direction={guideDirection}>
      <span className="ar-target-guide-arrow" aria-hidden="true">{guideArrow}</span>
      <span><strong>{guideText}</strong><small>{target.name} · 방위 {directionFor(current.az)} {Math.round(current.az)}° · 고도 {Math.round(current.alt)}°</small></span>
    </div>}
    <div className="camera-reticle" aria-hidden="true" />
    {constellationLines.length > 0 && <svg className="ar-constellation" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{constellationLines.map(({ a, b, code }, index) => {
      const pa = project(a.az, a.alt), pb = project(b.az, b.alt)
      if (pa.depth <= 0 || pb.depth <= 0 || Math.abs(angleDelta(a.az, b.az)) > 40 || (pa.x < -10 && pb.x < -10) || (pa.x > 110 && pb.x > 110)) return null
      return <line key={`${code}-${index}`} x1={pa.x} x2={pb.x} y1={pa.y} y2={pb.y} className="chart-constellation" />
    })}{showTarget && selectedConstellation && projected.depth > 0 && onstage(projected) && <text x={projected.x} y={projected.y - 3}>{selectedConstellation.name}</text>}</svg>}
    {trace.length > 1 && <><svg className="ar-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={polygon(trace)} /></svg>{trace.filter(p => p.delta % 60 === 0 && onstage(p)).map(pt => <span className={`ar-trace-point ${pt.delta === 0 ? 'ar-origin' : ''}`} data-side={pt.x > 82 ? 'left' : 'right'} key={pt.t} style={{ left: `${pt.x}%`, top: `${pt.y}%` }}><i /><span>{demoTime(pt.t).time}{pt.delta === 0 ? ' · 선택' : ''}</span></span>)}</>}
    {skyObjectsFor(selected, true).map(object => {
      const p = position(object, offset, location), point = project(p.az, p.alt)
      return p.alt > 0 && point.depth > 0 && onstage(point) && (showTarget || object.id !== selected?.id) && <Marker object={object} point={point} key={object.id} active={showTarget && object.id === selected?.id} camera onClick={() => onPick(object)} />
    })}
    {selected?.id === 'sun' && <div className="ar-below"><Icon name="info" size={18} />태양은 안전을 위해 AR 표식을 표시하지 않아요</div>}
    {outside && <button className="offscreen-cue" data-down={cue === '아래쪽' ? true : undefined} onClick={() => onHeading({ ...camera, az: wrap(current.az + 12), alt: clamp(current.alt + 4, 4, 83) })}><Icon name={cue === '오른쪽' ? 'arrow' : cue === '왼쪽' ? 'back' : 'up'} size={20} /><span><strong>{target.name}은 {cue}에 있어요</strong><small>눌러서 방향 맞추기</small></span></button>}
    {showTarget && selected && current.alt <= 0 && <div className="ar-below"><Icon name="info" size={18} />{target.name}은 지평선 아래에 있어요</div>}
    <span className="camera-caption">{offset === 0 ? '기준 시각의 위치' : `${demoTime(offset).time} · 이동 미리 보기`}</span>
  </div>
}

export function ConstellationArt({ code, name }: { code: string; name: string }) {
  const segments = constellationSegments.filter(([, , abbreviation]) => abbreviation === code)
  const starIds = [...new Set(segments.flatMap(([a, b]) => [a, b]))]
  const center = constellationCatalog.find(object => object.code === code)
  if (!center || !segments.length) return <svg className="detail-constellation" viewBox="0 0 150 106" role="img" aria-label={`${name} 별자리 선 자료 없음`} />
  const cosDec = Math.cos((center.decDegrees ?? 0) * Math.PI / 180)
  const points = new Map(starIds.map(index => {
    const star = constellationStars[index]
    return [index, { x: angleDelta(star[0], (center.raHours ?? 0) * 15) * cosDec, y: star[1] - (center.decDegrees ?? 0) }]
  }))
  const values = [...points.values()]
  const minX = Math.min(...values.map(point => point.x)), maxX = Math.max(...values.map(point => point.x))
  const minY = Math.min(...values.map(point => point.y)), maxY = Math.max(...values.map(point => point.y))
  const scale = Math.min(114 / Math.max(maxX - minX, .001), 78 / Math.max(maxY - minY, .001))
  const middleX = (minX + maxX) / 2, middleY = (minY + maxY) / 2
  const project = (point: { x: number; y: number }) => ({ x: 75 + (point.x - middleX) * scale, y: 53 - (point.y - middleY) * scale })
  return <svg className="detail-constellation" viewBox="0 0 150 106" role="img" aria-label={`${name}의 별자리 선`}>
    <g fill="none" stroke="#7688a8" strokeWidth="1">{segments.map(([a, b], index) => {
      const first = project(points.get(a)!), second = project(points.get(b)!)
      return <line key={index} x1={first.x} y1={first.y} x2={second.x} y2={second.y} />
    })}</g>
    {starIds.map(index => { const point = project(points.get(index)!); return <circle key={index} cx={point.x} cy={point.y} r="1.6" fill="#dce4f4" /> })}
  </svg>
}
