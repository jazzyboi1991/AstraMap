import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { asset, demoTime, maxTime, midnight, minTime } from './astronomy'
import type { Celestial } from './astronomy'
import Icon from './icons'
import type { IconName } from './icons'

export function ObjectArt({ object, className = '' }: { object: Celestial; className?: string }) {
  return object.art ? <img className={`object-art ${className}`} src={asset(object.art)} alt="" draggable="false" /> : <span className={`object-art object-art-placeholder ${className}`} aria-hidden="true"><Icon name={object.category === '별자리' ? 'constellation' : object.category === '별' ? 'star' : 'orbit'} size={30} /></span>
}

export function SearchBox({ value, onChange, label, autoFocus = false }: { value: string; onChange: (value: string) => void; label: string; autoFocus?: boolean }) {
  return <div className="search-box"><Icon name="search" size={20} /><input aria-label={label} placeholder={label} value={value} onChange={e => onChange(e.target.value)} type="search" autoFocus={autoFocus} />{value && <button className="icon-button" aria-label="검색어 지우기" onClick={() => onChange('')}><Icon name="close" size={17} /></button>}</div>
}

export function EmptyState({ icon, title, description, children }: { icon: IconName; title: string; description: string; children?: ReactNode }) {
  return <div className="empty-state"><Icon name={icon} size={23} /><h3>{title}</h3><p>{description}</p>{children}</div>
}

export function Modal({ title, onClose, children, sheet = true }: { title: string; onClose: () => void; children: ReactNode; sheet?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} className={`modal ${sheet ? 'sheet' : ''}`} aria-labelledby="modal-title" onCancel={e => { e.preventDefault(); onClose() }} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="modal-body"><div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="닫기"><Icon name="close" /></button></div>{children}</div>
  </dialog>
}

export function Ruler({ value, onChange, min, max, step, marks, now, special, label, valueText }: {
  value: number; onChange: (value: number) => void; min: number; max: number; step: number;
  marks: [number, string][]; now: number; special?: number; label: string; valueText: string;
}) {
  const x = (n: number) => 3 + (n - min) / (max - min) * 94
  const curve = (p: number) => 22 + ((p - 50) / 50) ** 2 * 12
  const count = Math.min(60, Math.round((max - min) / step))
  const selectedX = x(value)
  return <div className="time-ruler">
    <svg viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true">
      <path d="M3 32.6 Q50 11.4 97 32.6" className="ruler-base" />
      {Array.from({ length: count + 1 }, (_, i) => {
        const n = min + (max - min) * i / count, p = x(n), y = curve(p)
        return <line key={i} x1={p} x2={p} y1={y} y2={y - (marks.some(([m]) => m === n) ? 9 : 4)} className={n === special ? 'ruler-midnight' : 'ruler-tick'} />
      })}
      {now !== value && <line x1={x(now)} x2={x(now)} y1={curve(x(now)) + 1} y2={curve(x(now)) + 7} className="ruler-now" />}
      <line x1={selectedX} x2={selectedX} y1={curve(selectedX) - 16} y2={curve(selectedX) + 5} className="ruler-selected" />
    </svg>
    <div className="ruler-labels" aria-hidden="true">{marks.map(([n, text]) => <span key={n} className={n === special ? 'midnight-label' : ''} style={{ left: `${x(n)}%` }}>{text}</span>)}</div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} aria-label={label} aria-valuetext={valueText} />
  </div>
}

const timeMarks: [number, string][] = [[-150, '18시'], [30, '21시'], [midnight, '자정'], [390, '03시'], [570, '06시']]

export function TimeDock({ offset, onTime, compact = false, coordinates }: { offset: number; onTime: (value: number) => void; compact?: boolean; coordinates?: string }) {
  const time = demoTime(offset)
  return <section className={`time-dock ${compact ? 'time-dock-home' : ''}`} aria-label="관측 시간">
    <div className="time-top">
      <div className="time-meta"><span>{time.date}</span><strong>{time.time}</strong><span className="time-status">{time.status}</span></div>
      <button className="text-button time-reset" onClick={() => onTime(0)} disabled={offset === 0}><Icon name="target" size={16} />지금</button>
    </div>
    <Ruler value={offset} onChange={onTime} min={minTime} max={maxTime} step={15} marks={timeMarks} now={0} special={midnight} label="관측 시각 이동" valueText={`${time.date} ${time.time}, ${time.status}`} />
    {!compact && <div className="time-steps"><button className="text-button" aria-label="30분 이전" disabled={offset === minTime} onClick={() => onTime(Math.max(minTime, offset - 30))}><Icon name="back" size={15} />30분</button><span>{coordinates ?? '한국 현지 시각 · KST'}</span><button className="text-button" aria-label="30분 이후" disabled={offset === maxTime} onClick={() => onTime(Math.min(maxTime, offset + 30))}>30분<Icon name="arrow" size={15} /></button></div>}
  </section>
}

export function PageHeading({ title, description, end }: { title: string; description?: string; end?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{end}</div>
}
