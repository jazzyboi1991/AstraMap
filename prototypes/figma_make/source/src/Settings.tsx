import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { asset, clamp, locations, objects } from './astronomy'
import type { Celestial, Density, Layers } from './astronomy'
import { ObjectArt, PageHeading } from './components'
import Icon from './icons'
import type { IconName } from './icons'
import type { Correction } from './SkyGraphic'
import type { CameraPermission } from './Sky'

export type Panel = 'location' | 'calibration' | 'layers' | 'weather' | 'weather-state' | 'about' | 'tonight' | 'expected' | null

function SettingRow({ title, sub, icon, onClick, checked }: { title: string; sub: string; icon: IconName; onClick: () => void; checked?: boolean }) {
  return <button className="setting-row" role={checked === undefined ? undefined : 'switch'} aria-checked={checked} aria-label={checked === undefined ? undefined : title} onClick={onClick}><Icon name={icon} size={19} /><span><strong>{title}</strong><small>{sub}</small></span>{checked === undefined ? <Icon name="chevron" size={17} /> : <span className="switch-track"><i /></span>}</button>
}

export function LayerControls({ layers, onChange }: { layers: Layers; onChange: (layers: Layers) => void }) {
  const options: { id: Density; name: string; count: number }[] = [{ id:'city',name:'도심',count:8 },{ id:'suburb',name:'교외',count:16 },{ id:'dark',name:'어두운 하늘',count:28 }]
  return <>
    <p className="modal-copy">별 표시량을 직접 선택하세요. 주변 밝기를 측정한 값은 아니에요.</p>
    <div className="density-options" role="group" aria-label="별 표시량">{options.map(opt => <button key={opt.id} aria-pressed={layers.density === opt.id} onClick={() => onChange({ ...layers, density: opt.id })}><span className="density-preview" aria-hidden="true">{Array.from({length:opt.count},(_,i) => <i key={i} style={{ left:`${(i*29+14)%86+7}%`, top:`${(i*i*17+12)%82+8}%`, opacity: .42 + i%4*.14 }} />)}</span>{opt.name}</button>)}</div>
    <SettingRow title="별자리 연결선" sub="하늘 지도와 천구" icon="constellation" checked={layers.lines} onClick={() => onChange({...layers,lines:!layers.lines})} />
    <SettingRow title="천체 이름" sub="지도에서 선택한 천체 이름은 항상 표시" icon="star" checked={layers.labels} onClick={() => onChange({...layers,labels:!layers.labels})} />
    <SettingRow title="AR 별자리" sub="사진 위에 희미한 별자리 선 표시" icon="camera" checked={layers.arLines} onClick={() => onChange({...layers,arLines:!layers.arLines})} />
  </>
}

export function Calibration({ initial, onApply, onClose }: { initial: Correction; onApply: (value: Correction) => void; onClose: () => void }) {
  const [reference, setReference] = useState<Celestial | null>(null)
  const [draft, setDraft] = useState(initial)
  const previous = useRef<{x:number;y:number} | null>(null)
  const adjust = (x: number, y: number) => setDraft(p => ({ x: clamp(Math.round(p.x + x), -16, 16), y: clamp(Math.round(p.y + y), -16, 16) }))
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (!previous.current) return
    const rect = e.currentTarget.getBoundingClientRect(), x = (e.clientX - previous.current.x) / rect.width * 100, y = (e.clientY - previous.current.y) / rect.height * 100
    if (Math.abs(x) < 1 && Math.abs(y) < 1) return
    adjust(x,y); previous.current = { x:e.clientX,y:e.clientY }
  }
  if (!reference) return <><p className="modal-copy">위치를 아는 밝은 별이나 달을 선택하세요.</p><div className="choice-list">{[objects[1], objects[2], objects[0]].map(object => <button className="choice" key={object.id} onClick={() => setReference(object)}><ObjectArt object={object} />{object.name}<Icon name="chevron" size={17} /></button>)}</div><button className="text-button" onClick={onClose}>기준 천체가 보이지 않아요 · 나중에</button></>
  return <>
    <p className="modal-copy">기준 천체: {reference.name}. 화면을 끌어 표시와 실제 위치를 맞추세요.</p>
    <div className="calibration-preview" onPointerDown={e => { previous.current = {x:e.clientX,y:e.clientY}; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={drag} onPointerUp={() => {previous.current = null}} onPointerCancel={() => {previous.current = null}}><img src={asset('cheongju-ar')} alt="" draggable="false" /><span className="camera-reticle" /><span className="calibration-aim" style={{left:`${50+draft.x}%`,top:`${50+draft.y}%`}}><i />{reference.name}</span></div>
    <div className="calibration-controls"><div className="d-pad" role="group" aria-label="표식 미세 조정"><button className="icon-button" aria-label="위로" onClick={() => adjust(0,-2)} disabled={draft.y <= -16}><Icon name="up" /></button><button className="icon-button" aria-label="왼쪽으로" onClick={() => adjust(-2,0)} disabled={draft.x <= -16}><Icon name="back" /></button><button className="icon-button" aria-label="아래로" onClick={() => adjust(0,2)} disabled={draft.y >= 16}><Icon name="up" /></button><button className="icon-button" aria-label="오른쪽으로" onClick={() => adjust(2,0)} disabled={draft.x >= 16}><Icon name="arrow" /></button></div><div className="calibration-values"><span aria-live="polite">가로 {draft.x} · 세로 {draft.y}</span><button className="text-button" onClick={() => setDraft({x:0,y:0})}><Icon name="refresh" size={17} />초기화</button></div></div>
    <div className="sheet-actions"><button className="button button-secondary" onClick={onClose}>취소</button><button className="button button-primary" onClick={() => onApply(draft)}>보정 적용</button></div>
  </>
}

export default function Settings({ location, locationEnabled, camera, notifications, onLocationPermission, onCameraPermission, onNotifications, onPanel }: {
  location: number; locationEnabled: boolean; camera: CameraPermission; notifications: boolean;
  onLocationPermission: () => void; onCameraPermission: () => void; onNotifications: () => void; onPanel: (panel: Panel) => void;
}) {
  return <div className="shell-width page-content settings-page">
    <PageHeading title="설정" description="관측에 필요한 환경을 맞추세요." />
    <div className="settings-groups">
      <section><h2>관측 위치</h2><div><SettingRow title="지역 직접 선택" sub={locations[location].name} icon="pin" onClick={() => onPanel('location')} /><SettingRow title="위치 권한" sub={locationEnabled ? '허용됨' : '꺼짐 · 직접 선택한 위치 사용'} icon="shield" checked={locationEnabled} onClick={onLocationPermission} /></div></section>
      <section><h2>카메라와 방향</h2><div><SettingRow title="카메라 권한" sub={camera === 'prompt' ? 'AR을 처음 열 때 요청해요' : camera === 'granted' ? '허용됨' : '거부됨 · 지도는 계속 이용 가능'} icon="camera" checked={camera === 'granted'} onClick={onCameraPermission} /><SettingRow title="방향 보정" sub="천체 표식의 위치 조정" icon="target" onClick={() => onPanel('calibration')} /><SettingRow title="표시 항목" sub="별 표시량과 별자리 선" icon="layers" onClick={() => onPanel('layers')} /></div></section>
      <section><h2>알림</h2><div><SettingRow title="관측 알림" sub={notifications ? '켜짐 · 기기 알림은 전송되지 않아요' : '꺼짐'} icon="bell" checked={notifications} onClick={onNotifications} /></div></section>
      <section><h2>데이터와 앱</h2><div><SettingRow title="날씨 정보 및 출처" sub="기준 시각, 구름량, 강수 확률" icon="cloud" onClick={() => onPanel('weather')} /><SettingRow title="날씨 표시 설정" sub="관측 화면에 표시할 날씨 선택" icon="layers" onClick={() => onPanel('weather-state')} /><SettingRow title="AstraMap 정보" sub="앱 소개 및 관측 정보 안내" icon="info" onClick={() => onPanel('about')} /></div></section>
    </div>
    <p className="demo-note">앱에서 바꾼 설정은 기기의 시스템 권한에 영향을 주지 않아요.</p>
  </div>
}
