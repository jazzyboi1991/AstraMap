import { Body, DefineStar, Equator, Horizon, Observer } from 'astronomy-engine'

export const asset = (name: string) => {
  const inlineAssets = (window as Window & { __ASTRAMAP_INLINE_ASSETS__?: Record<string, string> }).__ASTRAMAP_INLINE_ASSETS__
  return inlineAssets?.[name] ?? `${import.meta.env.BASE_URL}astramap/${name}.webp`
}
export const categories = ['전체', '태양계', '별', '별자리', '심원천체', '즐겨찾기'] as const
export type Category = typeof categories[number]

export type Celestial = {
  id: string; name: string; english: string; code: string;
  category: Exclude<Category, '전체' | '즐겨찾기'>; kind: string; az: number; alt: number;
  speed: number; rise: number; curve: number; highlight: string; description: string;
  window: string; facts: [string, string][]; art?: string;
}

export const objects: Celestial[] = [
  { id: 'jupiter', name: '목성', english: 'Jupiter', code: '599', category: '태양계', kind: '행성', az: 137, alt: 32, speed: 14, rise: 9, curve: 2.9, highlight: '도심에서도 찾기 쉬운 밝기예요.', description: '목성은 태양계에서 가장 큰 행성이에요. 줄무늬는 서로 다른 방향으로 흐르는 구름 띠이며, 대적점은 오랫동안 이어진 거대한 폭풍이에요.', window: '20:30–23:30', facts: [['겉보기 밝기', '약 −2.3등급 · 기준 시각'], ['평균 지름', '약 139,800 km'], ['공전 주기', '약 11.9년']], art: 'jupiter' },
  { id: 'moon', name: '달', english: 'Moon', code: '301', category: '태양계', kind: '위성', az: 83, alt: 51, speed: 15, rise: .23, curve: .93, highlight: '주변이 밝아도 달의 모습을 살펴볼 수 있어요.', description: '달은 지구의 유일한 자연 위성이에요. 지구와 달, 태양이 이루는 각도에 따라 우리에게 보이는 밝은 면의 비율이 달라져요.', window: '19:00–00:30', facts: [['평균 거리', '약 384,400 km'], ['위상 변화 주기', '약 29.5일']], art: 'moon' },
  { id: 'sirius', name: '시리우스', english: 'Sirius', code: 'HIP 32349', category: '별', kind: '큰개자리의 별', az: 165, alt: 26, speed: 15, rise: 3, curve: 2.5, highlight: '남쪽에서 밝게 반짝이는 별이에요.', description: '시리우스는 큰개자리에서 가장 밝은 별이에요. 태양을 제외하면 지구의 밤하늘에서 가장 밝게 보여요.', window: '20:00–23:00', facts: [['겉보기 밝기', '−1.46등급'], ['소속 별자리', '큰개자리'], ['거리', '약 8.6광년']], art: 'sirius' },
  { id: 'orion', name: '오리온자리', english: 'Orion', code: 'ORI', category: '별자리', kind: '별자리', az: 177, alt: 53, speed: 15, rise: 2, curve: 2.4, highlight: '나란히 놓인 허리띠의 세 별을 찾아보세요.', description: '허리띠를 이루는 별 세 개를 먼저 찾으면 주변의 베텔게우스와 리겔도 쉽게 찾을 수 있어요.', window: '19:30–23:30', facts: [['대표 별', '베텔게우스, 리겔'], ['찾는 법', '나란히 늘어선 허리띠 별 3개']] },
  { id: 'pleiades', name: '플레이아데스 성단', english: 'Pleiades', code: 'M45', category: '심원천체', kind: '산개 성단', az: 57, alt: 35, speed: 17, rise: 1, curve: 3.1, highlight: '불빛이 적은 곳에서 별 무리를 찾아보세요.', description: '황소자리 방향의 산개 성단이에요. 비슷한 시기에 태어난 별들이 작은 무리를 이루고 있어요.', window: '19:30–22:00', facts: [['목록 번호', 'M45'], ['소속 별자리', '황소자리'], ['거리', '약 440광년']] },
  { id: 'betelgeuse', name: '베텔게우스', english: 'Betelgeuse', code: 'HIP 27989', category: '별', kind: '오리온자리의 별', az: 172, alt: 66, speed: 15, rise: 1, curve: 2.6, highlight: '오리온자리에서 붉은빛을 찾아보세요.', description: '오리온자리의 어깨에 해당하는 붉은 초거성이에요. 밝기가 시간에 따라 달라지는 변광성이기도 해요.', window: '19:30–23:30', facts: [['대표 색', '붉은 주황색'], ['소속 별자리', '오리온자리'], ['분류', '적색 초거성']] },
]

export const locations = [
  { name: '청주시', short: '청주', lat: 36.6424, lon: 127.4890 },
  { name: '서울특별시', short: '서울', lat: 37.5665, lon: 126.9780 },
  { name: '부산광역시', short: '부산', lat: 35.1796, lon: 129.0756 },
  { name: '제주특별자치도', short: '제주', lat: 33.4996, lon: 126.5312 },
]
let currentObserverLocation: { latitude: number; longitude: number } | null = null
export const setNativeObserverLocation = (location: { latitude: number; longitude: number } | null) => { currentObserverLocation = location }
export const directions = ['북', '북동', '동', '남동', '남', '남서', '서', '북서']
export const directionFor = (az: number) => directions[Math.round(wrap(az) / 45) % 8]
export const minTime = -150
export const maxTime = 570
export const midnight = 210
export const baseMinute = 20 * 60 + 30
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
export const wrap = (n: number) => ((n % 360) + 360) % 360
export const angleDelta = (az: number, heading: number) => ((az - heading + 540) % 360) - 180
export type Weather = 'ready' | 'cloudy' | 'loading' | 'unavailable'
export type Density = 'city' | 'suburb' | 'dark'
export type Layers = { density: Density; lines: boolean; labels: boolean; arLines: boolean }
export const defaultLayers: Layers = { density: 'city', lines: true, labels: true, arLines: false }

export function position(object: Celestial, offset: number, location: number) {
  const place = locations[location]
  const observer = new Observer(currentObserverLocation?.latitude ?? place.lat, currentObserverLocation?.longitude ?? place.lon, 0)
  const date = new Date(Date.now() + offset * 60_000)
  let body = object.id === 'moon' ? Body.Moon : object.id === 'jupiter' ? Body.Jupiter : Body.Star1
  if (body === Body.Star1) {
    const fixed: Record<string, [number, number, number]> = {
      sirius: [6.752477, -16.716116, 8.6],
      betelgeuse: [5.919529, 7.407063, 548],
      orion: [5.591, -1.2, 1000],
      pleiades: [3.791, 24.116, 444],
    }
    const [ra, dec, distance] = fixed[object.id] ?? [object.az / 15, object.alt, 100]
    DefineStar(body, ra, dec, distance)
  }
  const equatorial = Equator(body, date, observer, true, true)
  const horizontal = Horizon(date, observer, equatorial.ra, equatorial.dec, 'normal')
  const az = wrap(Math.round(horizontal.azimuth))
  const alt = Math.round(clamp(horizontal.altitude, -90, 90))
  return { az, alt, direction: directionFor(az) }
}

export function demoTime(offset = 0) {
  const date = new Date(Date.now() + offset * 60_000)
  const parts = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(date)
  const read = (type: string) => parts.find(part => part.type === type)?.value ?? ''
  const day = Number(read('day'))
  const weekday = read('weekday')
  const time = `${read('hour')}:${read('minute')}`
  return { date: `${read('month')}월 ${day}일 ${weekday}요일`, time, day, status: offset === 0 ? '지금' : `${Math.abs(offset)}분 ${offset < 0 ? '전' : '후'}` }
}

export function timeAboveHorizon(object: Celestial, location: number) {
  const times = Array.from({ length: (maxTime - minTime) / 5 + 1 }, (_, i) => minTime + i * 5).filter(t => position(object, t, location).alt > 0)
  return times.length ? [times[0], times[times.length - 1]] as const : null
}

export function matchesObject(object: Celestial, query: string) {
  const normalize = (value: string) => value.toLowerCase().replace(/[\s-]/g, '')
  return normalize(`${object.name} ${object.english} ${object.code}`).includes(normalize(query))
}

export function outlook(object: Celestial, weather: Weather, alt: number) {
  if (alt <= 0) return { label: '지평선 아래', reason: '지금은 지평선 아래예요. 시간 눈금을 움직여 보세요.' }
  if (weather === 'loading' || weather === 'unavailable') return { label: '날씨 확인 안 됨', reason: '위치는 볼 수 있지만, 날씨를 확인할 수 없어 관측 전망은 제공하지 않아요.' }
  if (weather === 'cloudy') return { label: '관측이 어려울 수 있음', reason: '구름이 많아요. 다른 시간대를 살펴보거나 구름이 걷힐 때 시도해 보세요.' }
  if (object.category === '심원천체' || alt < 15) return { label: '시야가 트인 곳 권장', reason: '주변 불빛이 적고 지평선이 트인 곳에서 찾아보세요.' }
  return { label: '관측하기 좋음', reason: object.highlight }
}

export function moonPhase(day: number) {
  const data = [
    { light: 53, rise: '11:08', set: '02:02' }, { light: 64, rise: '12:10', set: '03:05' },
    { light: 74, rise: '13:13', set: '04:02' }, { light: 83, rise: '14:16', set: '04:51' },
    { light: 90, rise: '15:17', set: '05:33' }, { light: 96, rise: '16:17', set: '06:08' }, { light: 99, rise: '17:16', set: '06:40' },
  ][clamp(day - 6, 0, 6)]
  return { ...data, name: day >= 12 ? '보름달에 가까워요' : '차오르는 달' }
}

