import { Body, DefineStar, Equator, Horizon, Illumination, MoonPhase, Observer, Refraction, Rotation_EQJ_EQD, SearchRiseSet, SiderealTime } from 'astronomy-engine'
import { catalogData } from './catalogData'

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
  window: string; facts: [string, string][]; art?: string; artGenerated?: boolean; visualMagnitude?: number | null; body?: string; raHours?: number; decDegrees?: number;
  distanceLy?: number | null; searchAliases?: string[]; regionCenter?: boolean; primary?: boolean;
  coordinateEpoch?: number; properMotionRaCosDecMasPerYear?: number | null; properMotionDecMasPerYear?: number | null;
}

const featuredObjects: Celestial[] = [
  { id: 'jupiter', name: '목성', english: 'Jupiter', code: '599', category: '태양계', kind: '행성', az: 137, alt: 32, speed: 14, rise: 9, curve: 2.9, highlight: '도심에서도 찾기 쉬운 밝기예요.', description: '목성은 태양계에서 가장 큰 행성이에요. 줄무늬는 서로 다른 방향으로 흐르는 구름 띠이며, 대적점은 오랫동안 이어진 거대한 폭풍이에요.', window: '20:30–23:30', facts: [['겉보기 밝기', '약 −2.3등급 · 기준 시각'], ['평균 지름', '약 139,800 km'], ['공전 주기', '약 11.9년']], art: 'jupiter', visualMagnitude: -2.3, primary: true },
  { id: 'moon', name: '달', english: 'Moon', code: '301', category: '태양계', kind: '위성', az: 83, alt: 51, speed: 15, rise: .23, curve: .93, highlight: '주변이 밝아도 달의 모습을 살펴볼 수 있어요.', description: '달은 지구의 유일한 자연 위성이에요. 지구와 달, 태양이 이루는 각도에 따라 우리에게 보이는 밝은 면의 비율이 달라져요.', window: '19:00–00:30', facts: [['평균 거리', '약 384,400 km'], ['위상 변화 주기', '약 29.5일']], art: 'moon', primary: true },
  { id: 'sirius', name: '시리우스', english: 'Sirius', code: 'HIP 32349', category: '별', kind: '큰개자리의 별', az: 165, alt: 26, speed: 15, rise: 3, curve: 2.5, highlight: '남쪽에서 밝게 반짝이는 별이에요.', description: '시리우스는 큰개자리에서 가장 밝은 별이에요. 태양을 제외하면 지구의 밤하늘에서 가장 밝게 보여요.', window: '20:00–23:00', facts: [['겉보기 밝기', '−1.46등급'], ['소속 별자리', '큰개자리'], ['거리', '약 8.6광년']], art: 'sirius', visualMagnitude: -1.46, primary: true },
  { id: 'orion', name: '오리온자리', english: 'Orion', code: 'Ori', category: '별자리', kind: '별자리', az: 177, alt: 53, speed: 15, rise: 2, curve: 2.4, highlight: '나란히 놓인 허리띠의 세 별을 찾아보세요.', description: '허리띠를 이루는 별 세 개를 먼저 찾으면 주변의 베텔게우스와 리겔도 쉽게 찾을 수 있어요.', window: '19:30–23:30', facts: [['대표 별', '베텔게우스, 리겔'], ['찾는 법', '나란히 늘어선 허리띠 별 3개']], primary: true },
  { id: 'pleiades', name: '플레이아데스 성단', english: 'Pleiades', code: 'M45', category: '심원천체', kind: '산개 성단', az: 57, alt: 35, speed: 17, rise: 1, curve: 3.1, highlight: '불빛이 적은 곳에서 별 무리를 찾아보세요.', description: '황소자리 방향의 산개 성단이에요. 비슷한 시기에 태어난 별들이 작은 무리를 이루고 있어요.', window: '19:30–22:00', facts: [['목록 번호', 'M45'], ['소속 별자리', '황소자리'], ['거리', '약 440광년']], primary: true },
  { id: 'betelgeuse', name: '베텔게우스', english: 'Betelgeuse', code: 'HIP 27989', category: '별', kind: '오리온자리의 별', az: 172, alt: 66, speed: 15, rise: 1, curve: 2.6, highlight: '오리온자리에서 붉은빛을 찾아보세요.', description: '오리온자리의 어깨에 해당하는 붉은 초거성이에요. 밝기가 시간에 따라 달라지는 변광성이기도 해요.', window: '19:30–23:30', facts: [['대표 색', '붉은 주황색'], ['소속 별자리', '오리온자리'], ['분류', '적색 초거성']], primary: true },
]

const solarFacts = (item: typeof catalogData.solarSystem[number]): [string, string][] => {
  const facts: [string, string][] = []
  const properties = item.properties
  if (item.magnitude !== null) facts.push(['겉보기 밝기', `약 ${item.magnitude}등급 · 기준값`])
  if (properties.equatorial_diameter_km !== null) facts.push(['적도 지름', `${properties.equatorial_diameter_km.toLocaleString('ko-KR')} km`])
  if (properties.mean_diameter_km !== null) facts.push(['평균 지름', `${properties.mean_diameter_km.toLocaleString('ko-KR')} km`])
  if (properties.mass_10e24_kg !== null) facts.push(['질량', `${properties.mass_10e24_kg.toLocaleString('ko-KR')} × 10²⁴ kg`])
  if (properties.orbital_period_days !== null) facts.push(['공전 주기', `약 ${properties.orbital_period_days.toLocaleString('ko-KR')}일`])
  if (item.spectralType) facts.push(['분광형', item.spectralType])
  facts.push(['자료 출처', properties.source ?? item.descriptionSource])
  return facts
}

const solarArtwork: Record<string, string> = {
  sun: 'sun', mercury: 'mercury', venus: 'venus', mars: 'mars', saturn: 'saturn', uranus: 'uranus', neptune: 'neptune',
}
const solarObjects: Celestial[] = catalogData.solarSystem.map(item => ({
  id: item.id, name: item.name, english: item.english, code: item.code, category: '태양계', kind: item.kind,
  az: 0, alt: 0, speed: 0, rise: 0, curve: 0, highlight: item.observationNote, description: item.description,
  window: '시각별 위치 계산', facts: solarFacts(item), body: item.body, visualMagnitude: item.magnitude,
  art: solarArtwork[item.id], artGenerated: Boolean(solarArtwork[item.id]),
  primary: ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'].includes(item.body),
}))

const displayNumber = (value: number | null | undefined, digits = 2) => value == null ? null : value.toFixed(digits)
const namedStarObjects: Celestial[] = catalogData.namedStars.map(item => {
  const facts: [string, string][] = []
  if (item.magnitude !== null) facts.push(['Johnson V 겉보기등급', `${item.magnitude.toFixed(2)}등급`])
  if (item.constellation) facts.push(['소속 별자리', item.constellation])
  if (item.spectralType) facts.push(['분광형', item.spectralType])
  if (item.distanceLy != null) facts.push(['거리', `약 ${Math.round(item.distanceLy).toLocaleString('ko-KR')}광년 · 시차 기반`])
  if (item.hip !== null) facts.push(['Hipparcos 번호', `HIP ${item.hip}`])
  facts.push(['적경', `${item.raHours.toFixed(4)} h`], ['적위', `${item.decDegrees.toFixed(4)}°`])
  if (item.parallaxMas !== null) facts.push(['시차', `${displayNumber(item.parallaxMas, 2)} ± ${displayNumber(item.parallaxErrorMas, 2)} mas`])
  if (item.properMotionRa !== null && item.properMotionDec !== null) facts.push(['고유운동', `RA ${displayNumber(item.properMotionRa, 2)}, Dec ${displayNumber(item.properMotionDec, 2)} mas/년`])
  if (item.bayer) facts.push(['바이어·목록 명칭', item.bayer])
  facts.push(['좌표 기준시각', item.epoch ?? '원본에 epoch 미표기'], ['측정 자료', item.source ?? 'IAU WGSN 이름표 좌표'])
  if (item.componentNote) facts.push(['구성원 식별 주의', item.componentNote])
  return {
    id: item.id, name: item.name, english: item.english, code: item.code, category: '별', kind: item.kind,
    az: 0, alt: 0, speed: 0, rise: 0, curve: 0, highlight: item.observationNote, description: item.description,
    window: '시각별 위치 계산', facts, raHours: item.raHours, decDegrees: item.decDegrees,
    distanceLy: item.distanceLy, coordinateEpoch: item.coordinateEpoch,
    properMotionRaCosDecMasPerYear: item.properMotionRa, properMotionDecMasPerYear: item.properMotionDec,
    searchAliases: [item.bayer ?? '', item.hip == null ? '' : `HIP ${item.hip}`, item.code].filter(Boolean),
    art: item.id === 'betelgeuse' ? 'betelgeuse' : undefined, artGenerated: item.id === 'betelgeuse',
    visualMagnitude: item.magnitude,
    primary: item.magnitude !== null && item.magnitude <= 0.5,
  }
})

const constellationObjects: Celestial[] = catalogData.constellations.map(item => ({
  id: item.id, name: item.name, english: item.english, code: item.code, category: '별자리', kind: item.kind,
  az: 0, alt: 0, speed: 0, rise: 0, curve: 0, highlight: item.observationNote, description: item.description,
  window: '계산 중심 참고점', raHours: item.raHours, decDegrees: item.decDegrees, coordinateEpoch: item.coordinateEpoch, distanceLy: 1000, regionCenter: true,
  primary: false,
  facts: [
    ['국제천문연맹 약칭', item.code], ['별자리 선', `${item.lineSegmentCount}개 연결 선`],
    ['대표 방향 좌표', `${item.raHours.toFixed(3)} h, ${item.decDegrees.toFixed(2)}°`],
    ['좌표 설명', '밝은 별자리 선 끝점들의 평균 방향을 계산한 참고점입니다. 공식 별자리 경계의 중심은 아닙니다.'],
  ],
}))

const deepSkyTypes: Record<string, string> = {
  '*Ass': '별무리', OCl: '산개성단', GCl: '구상성단', 'Cl+N': '성단·성운', G: '은하',
  GPair: '은하쌍', GTrpl: '은하 삼중체', GGroup: '은하군', PN: '행성상성운', HII: '전리수소영역',
  DrkN: '암흑성운', EmN: '발광성운', Neb: '성운', RfN: '반사성운', SNR: '초신성 잔해',
  Nova: '신성', Other: '기타 심원천체',
}
const deepSkyArtwork: Record<string, string> = {
  '13': 'hercules-cluster', '31': 'andromeda', '42': 'orion-nebula', '44': 'beehive-cluster', '45': 'pleiades',
}
const formatCatalogName = (sourceName: string) => {
  const match = sourceName.match(/^(NGC|IC|Mel|Cr|B|C)(\d+)$/i)
  return match ? `${match[1].toUpperCase()} ${Number(match[2])}` : sourceName
}
const deepSkyObjects: Celestial[] = catalogData.deepSky.items.map(row => {
  const [sourceName, raHours, decDegrees, type, constellation, magnitudeV, majorAxis, minorAxis, surfaceBrightness, hubbleType, messier, crossNGC, crossIC, commonNames, sourceCodes, primary] = row
  const id = messier === '45' ? 'pleiades' : `dso:${sourceName}`
  const name = messier === '45' ? '플레이아데스 성단' : messier ? `M ${messier}${commonNames[0] ? ` · ${commonNames[0]}` : ''}` : formatCatalogName(sourceName)
  const facts: [string, string][] = [['심원천체 유형', deepSkyTypes[type] ?? type]]
  if (messier) facts.push(['Messier 번호', `M ${messier}`])
  if (constellation) facts.push(['별자리 약칭', constellation])
  if (magnitudeV !== null) facts.push(['V 밴드 총등급', `${magnitudeV.toFixed(2)}등급`])
  if (majorAxis !== null) facts.push(['긴 지름', `${majorAxis.toFixed(2)}′`])
  if (minorAxis !== null) facts.push(['짧은 지름', `${minorAxis.toFixed(2)}′`])
  if (surfaceBrightness !== null) facts.push(['표면 밝기', `${surfaceBrightness.toFixed(2)} mag/arcsec²`])
  if (hubbleType) facts.push(['형태 분류', hubbleType])
  facts.push(['J2000 적경', `${raHours.toFixed(4)} h`], ['J2000 적위', `${decDegrees.toFixed(4)}°`])
  if (commonNames.length) facts.push(['영문 통용명', commonNames.join(', ')])
  if (crossNGC) facts.push(['NGC 교차 번호', crossNGC])
  if (crossIC) facts.push(['IC 교차 번호', crossIC])
  facts.push(['자료', `OpenNGC (${sourceCodes || '출처 코드 없음'})`])
  const english = commonNames[0] ?? sourceName
  return {
    id, name, english, code: messier ? `M ${messier}` : sourceName, category: '심원천체',
    kind: deepSkyTypes[type] ?? '심원천체', az: 0, alt: 0, speed: 0, rise: 0, curve: 0,
    highlight: '표의 총등급은 육안 관측을 보장하지 않아요. 도심에서는 광학 장비와 어두운 하늘이 필요할 수 있어요.',
    description: `${name}은(는) OpenNGC에서 ${deepSkyTypes[type] ?? type}으로 분류됩니다. 좌표는 J2000 기준입니다.`,
    window: 'J2000 좌표로 계산', facts, raHours, decDegrees, distanceLy: 1000,
    art: deepSkyArtwork[messier ?? ''], artGenerated: Boolean(deepSkyArtwork[messier ?? '']), visualMagnitude: magnitudeV,
    searchAliases: [sourceName, messier ? `M${messier}` : '', crossNGC ? `NGC ${crossNGC}` : '', crossIC ? `IC ${crossIC}` : '', ...commonNames].filter(Boolean),
    primary,
  }
})

const featuredIds = new Set(featuredObjects.map(object => object.id))
const solarById = new Map(solarObjects.map(object => [object.id, object]))
const starById = new Map(namedStarObjects.map(object => [object.id, object]))
const deepSkyById = new Map(deepSkyObjects.map(object => [object.id, object]))
const constellationById = new Map(constellationObjects.map(object => [object.id, object]))
const featuredWithSolarData = featuredObjects.map(object => {
  const solar = solarById.get(object.id)
  const star = starById.get(object.id)
  const deepSky = deepSkyById.get(object.id)
  const constellation = object.id === 'orion' ? constellationById.get('constellation:Ori') : undefined
  const data = solar ?? star ?? deepSky ?? constellation
  if (!data) return object
  const existingFacts = new Set(object.facts.map(([label]) => label))
  return {
    ...object, body: solar?.body, raHours: star?.raHours ?? deepSky?.raHours ?? constellation?.raHours,
    art: object.art ?? data.art, artGenerated: object.artGenerated ?? data.artGenerated,
    visualMagnitude: object.visualMagnitude ?? data.visualMagnitude,
    decDegrees: star?.decDegrees ?? deepSky?.decDegrees ?? constellation?.decDegrees,
    distanceLy: star?.distanceLy ?? deepSky?.distanceLy ?? object.distanceLy,
    regionCenter: constellation?.regionCenter ?? object.regionCenter,
    coordinateEpoch: star?.coordinateEpoch ?? (deepSky ? 2000 : constellation?.coordinateEpoch),
    properMotionRaCosDecMasPerYear: star?.properMotionRaCosDecMasPerYear,
    properMotionDecMasPerYear: star?.properMotionDecMasPerYear,
    searchAliases: [...(object.searchAliases ?? []), ...(star?.searchAliases ?? []), ...(deepSky?.searchAliases ?? [])],
    facts: [...object.facts, ...data.facts.filter(([label]) => !existingFacts.has(label))],
  }
})
export const objects: Celestial[] = [
  ...featuredWithSolarData,
  ...solarObjects.filter(object => !featuredIds.has(object.id)),
  ...namedStarObjects.filter(object => !featuredIds.has(object.id)),
  ...constellationObjects,
  ...deepSkyObjects.filter(object => !featuredIds.has(object.id)),
]

const defaultSkyObjects = objects.filter(object => object.primary && object.id !== 'sun')
const defaultCameraObjectIds = new Set(['moon', 'venus', 'mars', 'jupiter', 'saturn', 'sirius', 'betelgeuse'])
const defaultCameraObjects = defaultSkyObjects.filter(object => defaultCameraObjectIds.has(object.id))
export function skyObjectsFor(selected: Celestial | null, camera = false) {
  const visible = [...(camera ? defaultCameraObjects : defaultSkyObjects)]
  if (selected && !(camera && selected.id === 'sun') && !visible.some(object => object.id === selected.id)) visible.push(selected)
  return visible
}

export const locations = [
  { name: '청주시', short: '청주', lat: 36.6424, lon: 127.4890 },
  { name: '서울특별시', short: '서울', lat: 37.5665, lon: 126.9780 },
  { name: '부산광역시', short: '부산', lat: 35.1796, lon: 129.0756 },
  { name: '제주특별자치도', short: '제주', lat: 33.4996, lon: 126.5312 },
]
let currentObserverLocation: { latitude: number; longitude: number } | null = null
export const setNativeObserverLocation = (location: { latitude: number; longitude: number } | null) => { currentObserverLocation = location }
export const observerLocationKey = () => currentObserverLocation ? `${currentObserverLocation.latitude.toFixed(5)},${currentObserverLocation.longitude.toFixed(5)}` : 'preset'
export const directions = ['북', '북동', '동', '남동', '남', '남서', '서', '북서']
export const directionFor = (az: number) => directions[Math.round(wrap(az) / 45) % 8]
export const minTime = -360
export const maxTime = 360
const kstClock = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date())
const kstMinute = Number(kstClock.find(part => part.type === 'hour')?.value ?? 0) * 60 + Number(kstClock.find(part => part.type === 'minute')?.value ?? 0)
export const midnight = kstMinute <= 720 ? -kstMinute : 1440 - kstMinute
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
  const bodyByName: Record<string, Body> = {
    sun: Body.Sun, moon: Body.Moon, mercury: Body.Mercury, venus: Body.Venus, mars: Body.Mars,
    jupiter: Body.Jupiter, saturn: Body.Saturn, uranus: Body.Uranus, neptune: Body.Neptune,
  }
  const body = object.body ? bodyByName[object.body] : Body.Star1
  if (!object.body) {
    const sourceRa = (object.raHours ?? object.az / 15) * 15
    const sourceDec = object.decDegrees ?? object.alt
    const sourceEpoch = object.coordinateEpoch ?? 2000
    const yearsToJ2000 = 2000 - sourceEpoch
    const decJ2000 = sourceDec + (object.properMotionDecMasPerYear ?? 0) * yearsToJ2000 / 3_600_000
    const cosDec = Math.max(1e-6, Math.abs(Math.cos(sourceDec * Math.PI / 180)))
    const raJ2000 = sourceRa + (object.properMotionRaCosDecMasPerYear ?? 0) * yearsToJ2000 / (3_600_000 * cosDec)
    const distance = object.distanceLy ?? 1000
    DefineStar(body, raJ2000 / 15, decJ2000, Math.max(distance, 1))
  }
  const equatorial = Equator(body, date, observer, true, true)
  const horizontal = Horizon(date, observer, equatorial.ra, equatorial.dec, 'normal')
  const az = wrap(horizontal.azimuth)
  const alt = clamp(horizontal.altitude, -90, 90)
  return { az, alt, direction: directionFor(az) }
}

export type AtlasStar = readonly [raDeg: number, decDeg: number, vMag: number | null, epoch: number, pmRa: number | null, pmDec: number | null]
export type ConstellationStar = readonly [raDeg: number, decDeg: number, pmRa: number | null, pmDec: number | null, epoch: number]
export const starAtlas = catalogData.starAtlas as readonly AtlasStar[]
export const constellationStars = catalogData.constellationStars as readonly ConstellationStar[]
export const constellationSegments = catalogData.constellationSegments as readonly (readonly [number, number, string])[]

export type ChartFrame = {
  date: Date; latitude: number; longitude: number; siderealHours: number; precession: number[][];
  sinLat: number; cosLat: number;
}

export function chartFrame(offset: number, location: number): ChartFrame {
  const place = locations[location]
  const latitude = currentObserverLocation?.latitude ?? place.lat
  const longitude = currentObserverLocation?.longitude ?? place.lon
  const date = new Date(Date.now() + offset * 60_000)
  return {
    date, latitude, longitude, siderealHours: SiderealTime(date),
    precession: Rotation_EQJ_EQD(date).rot,
    sinLat: Math.sin(latitude * Math.PI / 180), cosLat: Math.cos(latitude * Math.PI / 180),
  }
}

export function horizontalDirection(raDeg: number, decDeg: number, frame: ChartFrame) {
  const hourAngle = (frame.siderealHours + frame.longitude / 15 - raDeg / 15) * Math.PI / 12
  const dec = decDeg * Math.PI / 180
  const sinDec = Math.sin(dec), cosDec = Math.cos(dec)
  const sinAlt = sinDec * frame.sinLat + cosDec * frame.cosLat * Math.cos(hourAngle)
  const altitude = Math.asin(clamp(sinAlt, -1, 1)) * 180 / Math.PI
  const east = -cosDec * Math.sin(hourAngle)
  const north = sinDec * frame.cosLat - cosDec * frame.sinLat * Math.cos(hourAngle)
  const azimuth = wrap(Math.atan2(east, north) * 180 / Math.PI)
  return { az: azimuth, alt: altitude }
}

export function starPoint(star: AtlasStar | ConstellationStar, frame: ChartFrame, constellation = false) {
  const [sourceRa, sourceDec] = star
  const epoch = constellation ? (star[4] as number) : (star[3] as number)
  const pmRa = (constellation ? star[2] : star[4]) as number | null
  const pmDec = (constellation ? star[3] : star[5]) as number | null
  const years = 2000 - epoch
  const decJ2000 = sourceDec + (pmDec ?? 0) * years / 3_600_000
  const cosDec = Math.max(1e-6, Math.abs(Math.cos(sourceDec * Math.PI / 180)))
  const raJ2000 = sourceRa + (pmRa ?? 0) * years / (3_600_000 * cosDec)
  const ra = raJ2000 * Math.PI / 180, dec = decJ2000 * Math.PI / 180
  const x0 = Math.cos(dec) * Math.cos(ra), y0 = Math.cos(dec) * Math.sin(ra), z0 = Math.sin(dec)
  const matrix = frame.precession
  // Astronomy Engine stores rotation matrices column-first, as in RotateVector.
  const x = matrix[0][0] * x0 + matrix[1][0] * y0 + matrix[2][0] * z0
  const y = matrix[0][1] * x0 + matrix[1][1] * y0 + matrix[2][1] * z0
  const z = matrix[0][2] * x0 + matrix[1][2] * y0 + matrix[2][2] * z0
  const raOfDate = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
  const decOfDate = Math.asin(clamp(z, -1, 1)) * 180 / Math.PI
  const direction = horizontalDirection(raOfDate, decOfDate, frame)
  return { ...direction, alt: direction.alt + Refraction('normal', direction.alt) }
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
  return normalize(`${object.name} ${object.english} ${object.code} ${(object.searchAliases ?? []).join(' ')}`).includes(normalize(query))
}

export function outlook(object: Celestial, weather: Weather, alt: number) {
  if (alt <= 0) return { label: '지평선 아래', reason: '지금은 지평선 아래예요. 시간 눈금을 움직여 보세요.' }
  if (weather === 'loading' || weather === 'unavailable') return { label: '날씨 확인 안 됨', reason: '위치는 볼 수 있지만, 날씨를 확인할 수 없어 관측 전망은 제공하지 않아요.' }
  if (weather === 'cloudy') return { label: '관측이 어려울 수 있음', reason: '구름이 많아요. 다른 시간대를 살펴보거나 구름이 걷힐 때 시도해 보세요.' }
  if (object.category === '심원천체' || alt < 15) return { label: '시야가 트인 곳 권장', reason: '주변 불빛이 적고 지평선이 트인 곳에서 찾아보세요.' }
  return { label: '관측하기 좋음', reason: object.highlight }
}

export function moonPhase(date: Date, location: number) {
  const phaseAngle = MoonPhase(date)
  const light = Math.round(Illumination(Body.Moon, date).phase_fraction * 100)
  const name = phaseAngle < 15 || phaseAngle >= 345 ? '삭에 가까워요'
    : phaseAngle < 75 ? '초승달'
      : phaseAngle < 105 ? '상현달'
        : phaseAngle < 165 ? '차오르는 볼록달'
          : phaseAngle < 195 ? '보름달에 가까워요'
            : phaseAngle < 255 ? '기우는 볼록달'
              : phaseAngle < 285 ? '하현달'
                : '그믐달'
  const place = locations[location]
  const observer = new Observer(currentObserverLocation?.latitude ?? place.lat, currentObserverLocation?.longitude ?? place.lon, 0)
  const dateParts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date)
  const part = (type: string) => Number(dateParts.find(item => item.type === type)?.value ?? 0)
  // Korea uses UTC+9 without daylight-saving changes. Search each selected KST
  // calendar day so rise/set labels cannot drift to a neighboring UTC date.
  const dayStart = new Date(Date.UTC(part('year'), part('month') - 1, part('day')) - 9 * 60 * 60 * 1000)
  const nextDay = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000)
  const eventTime = (direction: 1 | -1) => {
    const event = SearchRiseSet(Body.Moon, observer, direction, dayStart, 1)
    if (!event || event.date < dayStart || event.date >= nextDay) return '이 날 없음'
    return new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }).format(event.date)
  }
  const dateLabel = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(date)
  const dateShort = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' }).format(date)
  return { phaseAngle, light, name, rise: eventTime(1), set: eventTime(-1), dateLabel, dateShort }
}

