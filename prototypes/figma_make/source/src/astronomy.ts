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
  if (item.magnitude !== null) facts.push(['겉보기 밝기', `약 ${item.magnitude}등급 · 1 AU 기준값`])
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
  if (item.absoluteMagnitude !== null) facts.push(['절대등급 추정값', `${item.absoluteMagnitude.toFixed(2)}등급 · 성간 소광 미보정`])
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
const deepSkyDescriptions: Record<string, string> = {
  '1': '게성운(M1)은 1054년에 관측된 초신성 폭발의 잔해입니다. 중심에는 빠르게 회전하는 중성자별이 있고, 폭발 때 퍼져 나온 가스와 자기장이 지금도 주변에 에너지를 공급합니다. 황소자리 방향에 있지만 작고 희미해 망원경 관측 대상입니다.',
  '8': '석호성운(M8)은 궁수자리 방향에 있는 거대한 가스·먼지 구름이자 별 탄생 영역입니다. 안에 있는 젊은 별들이 내는 자외선이 가스를 빛나게 하고, 어두운 먼지 띠가 밝은 부분을 가로지릅니다. 어두운 하늘에서는 쌍안경으로도 찾아볼 수 있습니다.',
  '11': '야생오리성단(M11)은 방패자리의 산개성단입니다. 작은 망원경으로 보면 별들이 촘촘히 모인 모습이 날아가는 오리 떼를 닮아 이런 이름이 붙었습니다. 산개성단은 대체로 은하 원반 안에서 함께 태어난 별들의 모임입니다.',
  '13': '헤라클레스 구상성단(M13)은 수많은 오래된 별이 구형으로 빽빽하게 모인 구상성단입니다. 북반구에서 관측하기 좋은 대표 성단으로, 맨눈에는 어두운 하늘에서 희미한 얼룩처럼 보이고 쌍안경이나 망원경으로 별 무리의 질감을 더 잘 볼 수 있습니다.',
  '16': '독수리성운(M16)은 뱀자리의 별 탄생 영역으로, 성운 안의 젊은 별들이 가스와 먼지를 깎아 만든 기둥 모양 구조가 잘 알려져 있습니다. 허블 우주망원경 사진의 ‘창조의 기둥’은 이 성운 일부를 자세히 포착한 모습입니다.',
  '17': '오메가성운(M17)은 궁수자리 방향의 밝은 별 탄생 구름입니다. 가스가 별빛을 받아 빛나는 발광성운으로, 백조나 말발굽을 닮은 윤곽 때문에 백조성운·말발굽성운이라는 이름으로도 불립니다.',
  '20': '삼렬성운(M20)은 궁수자리의 별 탄생 영역으로, 어두운 먼지 띠가 밝은 성운을 세 부분으로 나누어 보이게 합니다. 가스가 빛나는 영역과 별빛을 반사하는 영역이 함께 있어 성운의 여러 모습을 한 대상에서 살펴볼 수 있습니다.',
  '27': '아령성운(M27)은 여우자리의 행성상성운입니다. 태양과 비슷한 별이 생애 마지막 단계에서 바깥층을 우주 공간으로 내보내며 만들어졌습니다. ‘행성상’이라는 이름은 둥근 모습이 옛 망원경에서 행성처럼 보인 데서 왔으며 행성과는 관계가 없습니다.',
  '31': '안드로메다은하(M31)는 우리은하와 이웃한 큰 나선은하입니다. 수많은 별과 가스·먼지로 이뤄져 있고, 맨눈으로 볼 때는 어두운 하늘에서 길게 퍼진 희미한 얼룩으로 보입니다. 가까운 은하의 구조와 별 탄생을 연구하는 중요한 대상입니다.',
  '33': '삼각형자리은하(M33)는 삼각형자리 방향에 있는 나선은하입니다. 우리은하와 안드로메다은하가 속한 은하군의 구성원이며, 정면에 가까운 방향에서 나선팔과 별 탄생 영역을 살펴볼 수 있습니다. 표면 밝기가 낮아 도심에서는 관측하기 어렵습니다.',
  '42': '오리온성운(M42)은 오리온자리 허리띠 아래에 있는 거대한 별 탄생 구름입니다. 뜨겁고 젊은 별들이 주변 가스를 빛나게 하며, 중심부의 사다리꼴성단에는 성운을 밝히는 밝은 별들이 모여 있습니다. 어두운 하늘에서는 맨눈으로도 희미하게 보이고 쌍안경으로 모양을 더 잘 확인할 수 있습니다.',
  '44': '벌집성단(M44)은 게자리의 산개성단으로, 맨눈에는 작은 안개처럼 보이고 쌍안경으로는 많은 별이 흩어진 모습을 볼 수 있습니다. 프레세페(Praesepe)라는 이름으로도 불리며, 같은 성단의 별들은 은하 안에서 함께 움직이는 별 무리를 이룹니다.',
  '45': '플레이아데스성단(M45)은 황소자리의 밝은 산개성단으로, 한국에서는 좀생이별이라고도 부릅니다. 맨눈으로는 몇 개의 푸른 별이 가까이 모여 보이고, 쌍안경을 들면 더 많은 구성원을 한 시야에 담을 수 있습니다. 별빛 주변의 푸른 성운은 성단 별빛이 지나가는 먼지에 반사되어 보입니다.',
  '51': '소용돌이은하(M51)는 사냥개자리의 나선은하로, 가까운 동반은하 NGC 5195와 중력으로 상호작용합니다. 선명한 나선팔의 가스와 먼지에서는 별이 만들어지고 있습니다. 작은 망원경으로는 희미한 얼룩으로 보이며, 사진에서 보이는 색과 세부 구조는 장시간 노출로 드러납니다.',
  '57': '고리성운(M57)은 거문고자리의 행성상성운입니다. 중심별이 바깥층을 내보내며 만든 가스 껍질을 거의 고리 방향에서 바라보기 때문에 도넛 모양으로 보입니다. 작은 망원경에서는 작고 흐릿한 고리로 보이며, 맨눈으로 볼 수 있는 천체는 아닙니다.',
  '81': '보데은하(M81)는 큰곰자리 방향의 나선은하입니다. 비교적 뚜렷한 나선 구조를 지녔고, 가까운 은하 M82와 함께 관측되는 경우가 많습니다. 은하 전체는 맨눈에 보이지 않을 만큼 희미해 쌍안경이나 망원경이 필요합니다.',
  '82': '시가은하(M82)는 큰곰자리 방향의 은하로, 옆면에 가까운 각도에서 길쭉하게 보입니다. 이웃 은하 M81과의 중력 상호작용은 중심부의 활발한 별 탄생과 가스 흐름에 영향을 줍니다. 어두운 하늘과 광학 장비가 있어야 관측할 수 있습니다.',
  '101': '바람개비은하(M101)는 큰곰자리의 정면에 가까운 나선은하입니다. 넓게 펼쳐진 나선팔에 별 탄생 영역이 점점이 놓여 있지만, 밝기가 넓은 면적에 퍼져 있어 총등급만으로 예상하는 것보다 관측이 어렵습니다. 어두운 하늘과 망원경이 필요합니다.',
  '104': '솜브레로은하(M104)는 처녀자리 방향에서 거의 옆으로 보이는 나선은하입니다. 밝고 둥근 중심부를 어두운 먼지 띠가 가로질러 모자와 비슷한 윤곽을 만듭니다. 사진에서는 뚜렷하지만 맨눈에는 보이지 않으며 망원경으로 관측합니다.',
  '5': 'M5는 뱀자리의 구상성단으로, 오래된 별들이 중력에 묶여 둥근 덩어리를 이룹니다. 바깥쪽 별은 비교적 성기고 중심으로 갈수록 별이 빽빽해집니다. 작은 망원경으로는 흐릿한 구름처럼 보이고 더 큰 장비에서 별을 분해할 수 있습니다.',
  '15': 'M15는 페가수스자리의 조밀한 구상성단입니다. 오래된 별들이 구형으로 모여 있으며 중심부에는 밀도가 특히 높습니다. 맨눈으로는 어두운 하늘에서 희미한 점으로 찾기 어렵고, 쌍안경이나 망원경이 도움이 됩니다.',
  '22': 'M22는 궁수자리의 밝은 구상성단으로, 남쪽 하늘에서 비교적 찾기 좋은 별 무리입니다. 수많은 오래된 별이 중력으로 묶여 공 모양을 이루며, 쌍안경으로는 뿌연 덩어리, 망원경으로는 별이 모인 모습으로 보입니다.',
}
const constellationNameByCode = new Map<string, string>(catalogData.constellations.map(item => [item.code, item.name]))
const deepSkyDescription = (name: string, type: string, constellation: string | null, magnitude: number | null, majorAxis: number | null, minorAxis: number | null, hubbleType: string | null, messier: string | null) => {
  if (messier && deepSkyDescriptions[messier]) return deepSkyDescriptions[messier]
  const place = constellation ? `${constellationNameByCode.get(constellation) ?? constellation} 방향` : '이 좌표'
  const magnitudeText = magnitude === null ? '' : ` 목록에 기록된 V 밴드 총등급은 ${magnitude.toFixed(2)}등급이지만, 이 값만으로 맨눈 관측 가능성을 판단할 수는 없습니다.`
  const sizeText = majorAxis === null ? '' : ` 긴 지름은 약 ${majorAxis.toFixed(1)}분각${minorAxis === null ? '' : `, 짧은 지름은 약 ${minorAxis.toFixed(1)}분각`}입니다.`
  const morphology = hubbleType ? ` 형태 분류는 ${hubbleType}입니다.` : ''
  const intro: Record<string, string> = {
    '별무리': '별들이 하늘에서 가까이 모여 보이는 별 무리입니다. 자료에 따라 중력으로 묶인 성단과 시선 방향에서 겹쳐 보이는 별 무리가 함께 포함될 수 있습니다.',
    '산개성단': '은하 원반 안에서 태어난 별들이 비교적 느슨하게 모인 성단입니다. 구성 별은 우주 공간에서 함께 움직이며, 나이가 들면 주변으로 흩어질 수 있습니다.',
    '구상성단': '오래된 별들이 중력으로 조밀하게 묶여 둥근 형태를 이루는 성단입니다. 중심부에 별이 빽빽해 작은 망원경에서는 뿌연 빛덩이로 보일 수 있습니다.',
    '성단·성운': '별들의 무리와 주변 가스·먼지가 한 시야에 함께 보이는 복합 천체입니다. 관측 자료에서 성단과 성운이 겹치거나 연결된 대상으로 분류됩니다.',
    '은하': '우리은하 바깥에 있는 별·가스·먼지의 거대한 집단입니다. 형태 분류가 제공되면 은하의 구조를 구분하는 참고 정보로 함께 표시합니다.',
    '은하쌍': '중력으로 서로 영향을 주거나 하늘에서 가까이 보이는 두 은하를 함께 기록한 대상입니다. 두 은하의 실제 상호작용 여부는 개별 거리 자료와 관측 연구로 확인해야 합니다.',
    '은하 삼중체': '세 은하가 가까운 하늘 영역에 모여 있는 대상으로 등록되어 있습니다. 실제로 한 중력계에 속하는지는 각 은하의 거리와 운동 자료를 함께 살펴야 합니다.',
    '은하군': '여러 은하가 모여 있는 작은 은하 집단입니다. 카탈로그의 이름과 좌표는 관측 대상을 찾는 기준이며, 구성원과 중력적 결합 여부는 별도 연구 자료가 필요합니다.',
    '행성상성운': '태양과 비슷한 질량의 별이 진화 마지막 단계에서 바깥층을 우주로 내보내며 만든 가스 껍질입니다. 이름과 달리 행성과는 관련이 없습니다.',
    '전리수소영역': '젊고 뜨거운 별의 자외선이 주변 수소 기체를 이온화해 빛나게 하는 영역입니다. 별이 태어나는 분자 구름 주변에서 발견되기도 합니다.',
    '암흑성운': '앞쪽의 차가운 먼지와 기체가 뒤에 있는 별빛을 가려 어둡게 보이는 구름입니다. 실제로 빛이 없는 빈 공간이 아니라 성간 물질이 밀집한 영역입니다.',
    '발광성운': '가스가 주변 별의 빛을 흡수한 뒤 다시 방출해 스스로 빛나는 성운입니다. 뜨거운 별 가까이에서 붉은 수소 방출선이 두드러지는 경우가 많습니다.',
    '성운': '우주 공간에 퍼진 가스와 먼지 구름을 가리키는 분류입니다. 빛을 내거나 반사하고, 때로는 배경 별빛을 가려 여러 모습으로 관측됩니다.',
    '반사성운': '주변 별에서 나온 빛이 성간 먼지에 산란되어 보이는 성운입니다. 성운 자체가 별빛처럼 강하게 빛나는 것이 아니라 가까운 별의 빛을 반사합니다.',
    '초신성 잔해': '별의 폭발 뒤 주변으로 퍼져 나간 가스와 충격파의 흔적입니다. 잔해의 팽창과 성분은 별의 마지막 진화와 폭발 과정을 연구하는 단서가 됩니다.',
    '신성': '백색왜성 표면에서 급격한 핵반응이 일어나 밝기가 크게 증가하는 현상 또는 그 잔해를 가리키는 분류입니다. 초신성과 달리 백색왜성 자체가 반드시 파괴되는 것은 아닙니다.',
    '기타 심원천체': 'OpenNGC에서 별·은하·성운 등 세부 유형을 확정하지 못해 기타로 묶은 심원천체입니다. 번호와 좌표를 기준으로 관측 자료를 더 확인할 수 있습니다.',
  }
  const kind = intro[type] ?? `OpenNGC에서 ${type}으로 분류한 심원천체입니다. 카탈로그 번호와 좌표는 다른 관측 자료와 대조할 때 쓰입니다.`
  return `${place}에서 찾을 수 있는 ${type} 가운데 하나가 ${name}입니다. ${kind}${morphology}${sizeText}${magnitudeText}`
}
const deepSkyDistanceLy: Record<string, number> = { '1': 6500, '8': 5200, '11': 6200, '13': 25000, '16': 7000, '20': 5000, '27': 1200, '31': 2500000, '42': 1500, '44': 600, '45': 445, '51': 31000000, '81': 11600000, '82': 12000000, '104': 28000000 }
const deepSkySourceByMessier: Record<string, string> = {
  '8': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-8/',
  '11': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-11/',
  '13': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-13/',
  '16': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-16/',
  '20': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-20/',
  '27': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-27/',
  '31': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/',
  '42': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/',
  '44': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-44/',
  '45': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-45/',
  '51': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-51/',
  '81': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-81/',
  '82': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-82/',
  '104': 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-104/',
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
  if (messier && deepSkySourceByMessier[messier]) facts.push(['설명·거리 출처', deepSkySourceByMessier[messier]])
  const english = commonNames[0] ?? sourceName
  return {
    id, name, english, code: messier ? `M ${messier}` : sourceName, category: '심원천체',
    kind: deepSkyTypes[type] ?? '심원천체', az: 0, alt: 0, speed: 0, rise: 0, curve: 0,
    highlight: '표의 총등급은 육안 관측을 보장하지 않아요. 도심에서는 광학 장비와 어두운 하늘이 필요할 수 있어요.',
    description: `${name} · ${deepSkyTypes[type] ?? type}`,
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
    ...object, body: solar?.body, description: data.description, raHours: star?.raHours ?? deepSky?.raHours ?? constellation?.raHours,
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

const factValue = (object: Celestial, label: string) => object.facts.find(([key]) => key === label)?.[1]
const numberFromFact = (object: Celestial, label: string) => {
  const value = factValue(object, label)
  if (!value) return null
  const parsed = Number.parseFloat(value.replaceAll(',', ''))
  return Number.isFinite(parsed) ? parsed : null
}

export function descriptionFor(object: Celestial) {
  if (object.category !== '심원천체') return object.description
  const messier = object.code.match(/^M\s*(\d+)$/)?.[1] ?? null
  const majorAxis = numberFromFact(object, '긴 지름')
  const minorAxis = numberFromFact(object, '짧은 지름')
  return deepSkyDescription(
    object.name,
    factValue(object, '심원천체 유형') ?? object.kind,
    factValue(object, '별자리 약칭') ?? null,
    numberFromFact(object, 'V 밴드 총등급'),
    majorAxis,
    minorAxis,
    factValue(object, '형태 분류') ?? null,
    messier,
  )
}

export function profileFor(object: Celestial, date = new Date()): [string, string][] {
  if (object.category === '태양계') {
    const profile: [string, string][] = [['분류', object.kind]]
    const bodyByName: Record<string, Body> = {
      sun: Body.Sun, moon: Body.Moon, mercury: Body.Mercury, venus: Body.Venus, mars: Body.Mars,
      jupiter: Body.Jupiter, saturn: Body.Saturn, uranus: Body.Uranus, neptune: Body.Neptune,
    }
    const body = object.body ? bodyByName[object.body] : undefined
    if (body) {
      const lighting = Illumination(body, date)
      profile.push(['지구와의 거리', `약 ${lighting.geo_dist.toFixed(4)} AU · ${(lighting.geo_dist * 149_597_870.7).toLocaleString('ko-KR', { maximumFractionDigits: 0 })} km`])
      profile.push(['겉보기 등급', `${lighting.mag.toFixed(2)}등급 · 현재 시각 계산값`])
    } else {
      profile.push(['지구와의 거리', '계산 자료 없음'])
      profile.push(['겉보기 등급', factValue(object, '겉보기 밝기') ?? '자료 없음'])
    }
    const diameter = factValue(object, '평균 지름') ?? factValue(object, '적도 지름')
    if (diameter) profile.push(['지름', diameter])
    const period = factValue(object, '공전 주기')
    if (period) profile.push(['공전 주기', period])
    const spectralType = factValue(object, '분광형')
    if (spectralType) profile.push(['분광형', spectralType])
    profile.push(['고유 밝기', object.body === 'sun' ? '절대등급 약 +4.83' : '별빛을 내지 않고 태양빛을 반사함'])
    return profile
  }
  if (object.category === '별') {
    return [
      ['분류', object.kind],
      ['거리', factValue(object, '거리') ?? '자료 없음'],
      ['겉보기 등급', factValue(object, 'Johnson V 겉보기등급') ?? '자료 없음'],
      ['절대등급', factValue(object, '절대등급 추정값') ?? '자료 없음'],
      ['분광형', factValue(object, '분광형') ?? '자료 없음'],
    ]
  }
  if (object.category === '별자리') {
    const line = factValue(object, '별자리 선')
    const coordinate = factValue(object, '대표 방향 좌표')
    return [
      ['분류', '국제천문연맹이 정한 하늘의 영역'],
      ['하늘 지도 연결선', line ?? '자료 없음'],
      ['대표 방향', coordinate ?? '자료 없음'],
      ['거리와 밝기', '별자리 자체에는 거리나 밝기가 없음'],
    ]
  }
  const profile: [string, string][] = [
    ['분류', factValue(object, '심원천체 유형') ?? object.kind],
    ['거리', '일부 대표 천체 외에는 카탈로그에 수록되지 않음'],
    ['겉보기 등급', factValue(object, 'V 밴드 총등급') ?? '자료 없음'],
    ['고유 밝기', '거리와 성간 소광을 반영한 값은 자료에 없음'],
  ]
  const major = factValue(object, '긴 지름'), minor = factValue(object, '짧은 지름')
  if (major) profile.push(['각지름', `${major}${minor ? ` × ${minor}` : ''}`])
  const morphology = factValue(object, '형태 분류')
  if (morphology) profile.push(['형태 분류', morphology])
  const messier = object.code.match(/^M\s*(\d+)$/)?.[1]
  const distance = messier ? deepSkyDistanceLy[messier] : null
  if (distance) profile[1] = ['거리', `약 ${distance.toLocaleString('ko-KR')}광년 · 참고값`]
  return profile
}

const defaultSkyObjects = objects.filter(object => object.primary && object.id !== 'sun')
const defaultCameraObjectIds = new Set(['moon', 'venus', 'mars', 'jupiter', 'saturn', 'sirius', 'betelgeuse'])
const defaultCameraObjects = defaultSkyObjects.filter(object => defaultCameraObjectIds.has(object.id))
export function skyObjectsFor(selected: Celestial | null, camera = false) {
  const visible = [...(camera ? defaultCameraObjects : defaultSkyObjects)]
  if (selected && !(camera && selected.id === 'sun') && !visible.some(object => object.id === selected.id)) visible.push(selected)
  return visible
}

export const locations = [
  // Coordinates are only a safe initialization sentinel; the app gates
  // observation screens until a live device location has arrived.
  { name: '현재 위치', short: '현재 위치', lat: 0, lon: 0 },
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

export const lunarIllumination = (offset: number) => Illumination(Body.Moon, new Date(Date.now() + offset * 60_000)).phase_fraction

