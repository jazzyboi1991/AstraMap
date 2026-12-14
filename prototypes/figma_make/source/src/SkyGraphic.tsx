import { useRef } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { angleDelta, asset, clamp, demoTime, directionFor, objects, position, wrap } from './astronomy'
import type { Celestial, Layers } from './astronomy'
import Icon from './icons'

export type View = { az: number; alt: number; zoom: number }
export type Correction = { x: number; y: number }
export type CameraView = { az: number; alt: number }
export const homeView: View = { az: 124, alt: 43, zoom: 1 }
export const defaultView: View = { az: 137, alt: 34, zoom: 1 }
type Point = { x: number; y: number }
const chartPoint = (az: number, alt: number, view: View): Point => ({ x: 50 + angleDelta(az, view.az) * view.zoom / 1.52, y: 50 + (view.alt - alt) * view.zoom / .93 })
const onstage = ({ x, y }: Point) => x > 5 && x < 95 && y > 8 && y < 89
const polygon = (pts: Point[]) => pts.map(p => `${p.x},${p.y}`).join(' ')
const random = (n: number) => ((Math.sin(n * 78.233) * 43758.5453) % 1 + 1) % 1
const field = Array.from({ length: 550 }, (_, i) => ({ az: random(i + 3) * 360, alt: random(i + 740) * 86, alpha: .24 + random(i + 20) * .63, size: i % 19 === 0 ? 2.55 : i % 5 === 0 ? 1.8 : 1.15 }))

const shapes = [
  { id: 'orion', label: '오리온자리', anchor: objects[3], nodes: [[-16, 13], [-8, 8], [5, 11], [-3, 0], [0, -2], [3, -3], [7, -14], [-9, -16], [13, 13]], edges: [[0,1], [1,2], [1,3], [2,5], [3,4], [4,5], [3,7], [7,6], [6,5], [2,8]] },
  { id: 'taurus', label: '황소자리', anchor: objects[4], nodes: [[-17, 8], [-6, 5], [2, 9], [11, 17], [8, 4], [16, 9], [-9, -1]], edges: [[0,1], [1,2], [2,3], [2,4], [4,5], [1,6]] },
]

export function Marker({ object, point, active, onClick, named = true, camera = false }: {
  object: Celestial; point: Point; active: boolean; onClick: () => void; named?: boolean; camera?: boolean;
}) {
  return <button className={`celestial-marker marker-${object.id} ${camera ? 'camera-marker' : ''}`} data-side={point.x > 70 ? 'left' : 'right'} aria-label={object.name} aria-pressed={active} onClick={onClick} style={{ left: `${point.x}%`, top: `${point.y}%` }}>
    <span className="marker-ring"><span className="marker-dot" /></span>
    {(named || active) && <span className="marker-label">{object.name}</span>}
  </button>
}

function useViewGesture(view: View, onView?: (view: View) => void) {
  const pointers = useRef(new Map<number, Point>())
  const distance = (p: Point[]) => p.length === 2 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0
  const center = (p: Point[]) => ({ x: p.reduce((a, b) => a + b.x, 0) / p.length, y: p.reduce((a, b) => a + b.y, 0) / p.length })
  const end = (event: PointerEvent<HTMLDivElement>) => { pointers.current.delete(event.pointerId) }
  return {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (!onView || (event.target as Element).closest('button') || pointers.current.size >= 2) return
      event.currentTarget.setPointerCapture(event.pointerId)
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (!onView || !pointers.current.has(event.pointerId)) return
      const before = [...pointers.current.values()]
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      const after = [...pointers.current.values()], a = center(before), b = center(after)
      const zoom = distance(before) > 0 ? clamp(view.zoom * distance(after) / distance(before), .7, 3.5) : view.zoom
      onView({ az: wrap(view.az - (b.x - a.x) * 152 / event.currentTarget.clientWidth / view.zoom), alt: clamp(view.alt + (b.y - a.y) * 93 / event.currentTarget.clientHeight / view.zoom, 0, 85), zoom })
    },
    onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end,
  }
}

export function StarChart({ variant, view, offset, location, selected, layers, onPick, onView }: {
  variant: 'home' | 'map'; view: View; offset: number; location: number; selected: Celestial | null;
  layers: Layers; onPick: (object: Celestial) => void; onView?: (view: View) => void;
}) {
  const gesture = useViewGesture(view, onView)
  const density = variant === 'home' ? 340 : { city: 200, suburb: 350, dark: 550 }[layers.density]
  const plotted = field.slice(0, density).flatMap(star => {
    const pt = chartPoint(wrap(star.az + offset / 5), star.alt, view)
    return onstage(pt) ? [{ ...pt, alpha: star.alpha, size: star.size }] : []
  })
  const trace = selected && variant === 'home' ? [-90, -60, -30, 0, 30, 60, 90, 120, 150].map(t => {
    const p = position(selected, t, location); return chartPoint(p.az, p.alt, view)
  }) : []
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onView || event.target !== event.currentTarget) return
    const next: Record<string, View> = {
      ArrowRight: { ...view, az: wrap(view.az + 10) }, ArrowLeft: { ...view, az: wrap(view.az - 10) },
      ArrowUp: { ...view, alt: clamp(view.alt + 8, 0, 85) }, ArrowDown: { ...view, alt: clamp(view.alt - 8, 0, 85) },
      '+': { ...view, zoom: clamp(view.zoom + .2, .7, 3.5) }, '-': { ...view, zoom: clamp(view.zoom - .2, .7, 3.5) },
    }
    if (next[event.key]) { event.preventDefault(); onView(next[event.key]) }
  }
  return <div className={`stellar-field field-${variant}`} role="region" aria-label={variant === 'home' ? '오늘 밤의 천체' : '이동 가능한 하늘 지도'} tabIndex={onView ? 0 : undefined} {...gesture} onKeyDown={key}>
    <svg className="chart-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M-3 85 Q50 67 103 85 M-3 66 Q50 48 103 66 M-3 43 Q50 28 103 43" className="chart-grid" />
      <path d="M18 -4 Q27 41 21 89 M50 -4 V89 M82 -4 Q73 41 79 89" className="chart-grid chart-meridians" />
      {(variant === 'home' || layers.lines) && shapes.map(shape => {
        const center = position(shape.anchor, offset, location)
        const pts = shape.nodes.map(([x, y]) => chartPoint(wrap(center.az + x), center.alt + y, view))
        return <g key={shape.id}>{shape.edges.map(([a,b]) => <line key={`${a}-${b}`} x1={pts[a].x} x2={pts[b].x} y1={pts[a].y} y2={pts[b].y} className="chart-constellation" />)}</g>
      })}
      {trace.length > 0 && <polyline points={polygon(trace)} className="chart-trace" />}
    </svg>
    {plotted.map((p, i) => <i key={i} className="field-star" style={{ left: `${p.x}%`, top: `${p.y}%`, opacity: p.alpha, width: p.size, height: p.size }} />)}
    {(variant === 'home' || layers.lines) && shapes.map(shape => {
      const center = position(shape.anchor, offset, location)
      const tag = chartPoint(center.az - 5, center.alt - 12, view)
      return <div key={shape.id} aria-hidden="true">{shape.nodes.map(([dx,dy], i) => {
        const pt = chartPoint(wrap(center.az + dx), center.alt + dy, view)
        return onstage(pt) && <i key={i} className="field-star constellation-star" style={{ left: `${pt.x}%`, top: `${pt.y}%` }} />
      })}{onstage(tag) && (layers.labels || variant === 'home') && <span className="constellation-name" style={{ left: `${tag.x}%`, top: `${tag.y}%` }}>{shape.label}</span>}</div>
    })}
    {objects.filter(o => selected?.id === o.id || ['moon', 'jupiter', 'sirius'].includes(o.id)).map(object => {
      const p = position(object, offset, location), point = chartPoint(p.az, p.alt, view)
      return p.alt > 0 && onstage(point) && <Marker object={object} point={point} active={object.id === selected?.id} named={variant === 'map' && layers.labels && (!selected || object.id === 'moon')} onClick={() => onPick(object)} key={object.id} />
    })}
    <div className="chart-directions" aria-hidden="true"><span>{directionFor(view.az - 45)}</span><span>{directionFor(view.az)} <b>{Math.round(view.az)}°</b></span><span>{directionFor(view.az + 45)}</span></div>
  </div>
}

const domePoint = (az: number, alt: number) => {
  const d = (90 - alt) * 42 / 90, a = az * Math.PI / 180
  return { x: 50 + Math.sin(a) * d, y: 50 - Math.cos(a) * d }
}

export function Dome({ offset, location, selected, layers, onFocus }: { offset: number; location: number; selected: Celestial | null; layers: Layers; onFocus: (view: View, object?: Celestial) => void }) {
  const count = { city: 58, suburb: 110, dark: 190 }[layers.density]
  return <div className="dome" aria-label="천구 전체 보기">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="42" className="dome-horizon" />
      {[14,28].map(r => <circle key={r} cx="50" cy="50" r={r} className="dome-grid-line" />)}
      <path d="M8 50H92 M50 8V92" className="dome-grid-line" />
      {Array.from({length: 36}, (_, i) => { const out = domePoint(i*10, 0), end = domePoint(i*10, i%3 === 0 ? 5 : 2.5); return <line key={i} x1={out.x} y1={out.y} x2={end.x} y2={end.y} className="dome-tick" /> })}
      {field.slice(0,count).map((s,i) => { const p = domePoint(s.az + offset / 5, s.alt); return <circle key={i} cx={p.x} cy={p.y} r={s.size/7} fill="currentColor" opacity={s.alpha} /> })}
      {layers.lines && shapes.map(s => {
        const p = position(s.anchor, offset, location), pts = s.nodes.map(([dx,dy]) => domePoint(wrap(p.az + dx), Math.max(0,p.alt + dy)))
        return p.alt > 0 && <g key={s.id}>{s.edges.map(([a,b]) => <line key={`${a}-${b}`} x1={pts[a].x} x2={pts[b].x} y1={pts[a].y} y2={pts[b].y} className="chart-constellation" />)}</g>
      })}
      <text x="50" y="5" className="dome-north">북</text><text x="95" y="51">동</text><text x="50" y="97">남</text><text x="5" y="51">서</text><text x="50" y="47" className="zenith">천정</text>
    </svg>
    <button className="dome-surface" aria-label="천정 방향의 하늘 지도로 확대" onClick={e => {
      if (e.detail === 0) { onFocus({ az: 0, alt: 85, zoom: 1.55 }); return }
      const box = e.currentTarget.getBoundingClientRect(), x = (e.clientX - box.left) / box.width - .5, y = (e.clientY - box.top) / box.height - .5
      onFocus({ az: wrap(Math.atan2(x, -y) * 180 / Math.PI), alt: clamp(90 - Math.hypot(x,y) / .42 * 90, 5, 85), zoom: 1.45 })
    }} />
    {objects.filter(o => selected?.id === o.id || ['moon','jupiter','sirius'].includes(o.id)).map(object => {
      const p = position(object, offset, location)
      return p.alt > 0 && <Marker object={object} key={object.id} point={domePoint(p.az,p.alt)} active={object.id === selected?.id} named={!selected} onClick={() => onFocus({ az: p.az, alt: p.alt, zoom: 1.45 }, object)} />
    })}
  </div>
}

export function CameraScene({ selected, offset, location, heading, correction, path, layers, onHeading, onPick }: {
  selected: Celestial | null; offset: number; location: number; heading: CameraView | null; correction: Correction; path: boolean; layers: Layers;
  onHeading: (view: CameraView) => void; onPick: (object: Celestial) => void;
}) {
  const target = selected ?? objects[0]
  const base = position(target, 0, location), current = position(target, offset, location)
  const camera = heading ?? { az: wrap(base.az - 49), alt: base.alt + 4 }
  const gesture = useViewGesture({ ...camera, zoom: 2 }, next => onHeading({ az: next.az, alt: next.alt }))
  const project = (az: number, alt: number): Point => ({ x: 50 + angleDelta(az, camera.az) * 1.35 + correction.x, y: 50 + (camera.alt - alt) * 1.8 + correction.y })
  const projected = project(current.az, current.alt)
  const outside = Boolean(selected && current.alt > 0 && !onstage(projected))
  const horizontal = projected.x > 80 || projected.x < 20
  const cue = horizontal ? (projected.x > 80 ? '오른쪽' : '왼쪽') : (projected.y < 50 ? '위쪽' : '아래쪽')
  const trace = path && selected ? Array.from({ length: 13 }, (_, i) => i * 15).map(t => { const p = position(selected, t, location); return { ...project(p.az, p.alt), t, alt: p.alt } }).filter(p => p.alt > 0) : []
  return <div className="camera-scene" role="region" aria-label="청주 도심 배경의 AR 관측 화면" {...gesture}>
    <img className="camera-photo" src={asset('cheongju-ar')} alt="해가 진 청주를 재현한 아파트와 하늘" draggable="false" style={{ '--photo-x': `${50 - clamp(angleDelta(camera.az, base.az + 12) / 5, -8, 8)}%` } as CSSProperties} />
    <div className="camera-readout"><span>청주 도심 배경</span><span>{directionFor(camera.az)} {Math.round(camera.az)}° <i /> 기울기 {Math.round(camera.alt)}°</span></div>
    <div className="camera-reticle" aria-hidden="true" />
    {layers.arLines && <svg className="ar-constellation" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M17 29 31 21 41 32 50 20 58 28 M41 32 39 43 34 49" className="chart-constellation" /><text x="29" y="19">오리온자리</text></svg>}
    {trace.length > 1 && <><svg className="ar-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={polygon(trace)} /></svg>{trace.filter(p => p.t % 60 === 0 && onstage(p) && p.t !== offset).map(pt => <span className={`ar-trace-point ${pt.t === 0 ? 'ar-origin' : ''}`} data-side={pt.x > 82 ? 'left' : 'right'} key={pt.t} style={{ left: `${pt.x}%`, top: `${pt.y}%` }}><i /><span>{demoTime(pt.t).time}{pt.t === 0 ? ' · 지금' : ''}</span></span>)}</>}
    {objects.filter(o => o.id === selected?.id || ['moon','jupiter','sirius'].includes(o.id)).map(object => {
      const p = position(object, offset, location), point = project(p.az, p.alt)
      return p.alt > 0 && onstage(point) && <Marker object={object} point={point} key={object.id} active={object.id === selected?.id} camera onClick={() => onPick(object)} />
    })}
    {outside && <button className="offscreen-cue" data-down={cue === '아래쪽' ? true : undefined} onClick={() => onHeading({ az: wrap(current.az + 12), alt: clamp(current.alt + 4, 4, 83) })}><Icon name={cue === '오른쪽' ? 'arrow' : cue === '왼쪽' ? 'back' : 'up'} size={20} /><span><strong>{target.name}은 {cue}에 있어요</strong><small>눌러서 방향 맞추기</small></span></button>}
    {selected && current.alt <= 0 && <div className="ar-below"><Icon name="info" size={18} />{target.name}은 지평선 아래에 있어요</div>}
    <span className="camera-caption">{offset === 0 ? '기준 시각의 위치' : `${demoTime(offset).time} · 이동 미리 보기`}</span>
  </div>
}

export function ConstellationArt() {
  return <svg className="detail-constellation" viewBox="0 0 150 106" aria-label="오리온자리 별 배치"><g fill="none" stroke="#7688a8" strokeWidth="1"><path d="M27 20 44 40 67 29 78 53 60 50 49 47 39 80 96 84 78 53 M67 29 94 20 107 8" /></g>{[[27,20],[44,40],[67,29],[78,53],[60,50],[49,47],[39,80],[96,84],[94,20],[107,8]].map(([x,y], i) => <circle key={i} cx={x} cy={y} r={i === 2 || i === 7 ? 2.5 : 1.45} fill={i === 2 ? '#efd7a5' : '#dce4f4'} />)}</svg>
}
