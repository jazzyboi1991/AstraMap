import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Dimensions, Image, ImageBackground, Pressable, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { DeviceMotion } from 'expo-sensors';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { Body, DefineStar, Equator, Horizon, Observer } from 'astronomy-engine';

const C = {
  ink: '#090D17', night: '#111A2B', panel: '#111A2B', raised: '#172238',
  paper: '#EDF1F8', muted: '#B0BCD1', dim: '#97A5BF', line: '#29344B',
  mint: '#EFD7A5', acid: '#EFD7A5', gold: '#EFD7A5', coral: '#EF927B',
};
type Tab = 'home' | 'sky' | 'catalog' | 'settings';
type Target = { id: string; name: string; english: string; kind: string; body?: Body; ra?: number; dec?: number; distance?: number; magnitude: string; tip: string };

const targets: Target[] = [
  { id: 'moon', name: '달', english: 'Moon', kind: '위성', body: Body.Moon, magnitude: '밝음', tip: '달은 도심에서도 관찰할 수 있어요.' },
  { id: 'venus', name: '금성', english: 'Venus', kind: '행성', body: Body.Venus, magnitude: '−4.0등급 안팎', tip: '해 뜨기 전이나 해 진 직후에 찾아보세요.' },
  { id: 'jupiter', name: '목성', english: 'Jupiter', kind: '행성', body: Body.Jupiter, magnitude: '−2.0등급 안팎', tip: '밝은 행성이라 도심에서도 비교적 찾기 쉬워요.' },
  { id: 'mars', name: '화성', english: 'Mars', kind: '행성', body: Body.Mars, magnitude: '계절에 따라 다름', tip: '밝기는 지구와의 거리에 따라 크게 달라져요.' },
  { id: 'saturn', name: '토성', english: 'Saturn', kind: '행성', body: Body.Saturn, magnitude: '0~1등급 안팎', tip: '밝은 도심에서는 주변이 트인 곳이 좋아요.' },
  { id: 'sirius', name: '시리우스', english: 'Sirius', kind: '큰개자리 · 항성', ra: 6.7524770272, dec: -16.7161158239, distance: 8.6, magnitude: '−1.44등급', tip: '밤하늘에서 가장 밝게 보이는 항성이에요.' },
  { id: 'vega', name: '베가', english: 'Vega', kind: '거문고자리 · 항성', ra: 18.6156490067, dec: 38.7836917975, distance: 25, magnitude: '0.03등급', tip: '여름철 대삼각형을 찾는 기준점으로 좋아요.' },
  { id: 'betelgeuse', name: '베텔게우스', english: 'Betelgeuse', kind: '오리온자리 · 항성', ra: 5.9195292397, dec: 7.4070627358, distance: 548, magnitude: '변광성', tip: '오리온자리 어깨에 있는 붉은 초거성이에요.' },
  { id: 'polaris', name: '북극성', english: 'Polaris', kind: '작은곰자리 · 항성', ra: 2.5303010451, dec: 89.2641095153, distance: 447, magnitude: '1.97등급', tip: '북쪽 하늘에서 북극성의 고도는 대략 위도와 같아요.' },
  { id: 'altair', name: '알타이르', english: 'Altair', kind: '독수리자리 · 항성', ra: 19.8463886103, dec: 8.8683219864, distance: 16.7, magnitude: '0.76등급', tip: '여름철 대삼각형을 이루는 별 중 하나예요.' },
];
const locations = [
  { name: '청주시', lat: 36.6424, lon: 127.4890 },
  { name: '서울특별시', lat: 37.5665, lon: 126.9780 },
  { name: '부산광역시', lat: 35.1796, lon: 129.0756 },
  { name: '제주특별자치도', lat: 33.4996, lon: 126.5312 },
];
const stars = targets.filter(t => t.ra !== undefined);
const artwork: Record<string, number> = {
  moon: require('./assets/astramap/moon.webp'),
  jupiter: require('./assets/astramap/jupiter.webp'),
  sirius: require('./assets/astramap/sirius.webp'),
};
const width = Dimensions.get('window').width;
const hour = (date: Date) => date.toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });
const compass = (az: number) => ['북', '북동', '동', '남동', '남', '남서', '서', '북서'][Math.round((((az % 360) + 360) % 360) / 45) % 8];

function coordinates(target: Target, date: Date, lat: number, lon: number) {
  const observer = new Observer(lat, lon, 0);
  if (target.ra !== undefined && target.dec !== undefined) {
    const body = [Body.Star1, Body.Star2, Body.Star3, Body.Star4, Body.Star5][stars.findIndex(s => s.id === target.id) % 5];
    DefineStar(body, target.ra, target.dec, target.distance ?? 10);
    const eq = Equator(body, date, observer, true, true);
    const hz = Horizon(date, observer, eq.ra, eq.dec, 'normal');
    return { az: (hz.azimuth + 360) % 360, alt: hz.altitude };
  }
  const eq = Equator(target.body!, date, observer, true, true);
  const hz = Horizon(date, observer, eq.ra, eq.dec, 'normal');
  return { az: (hz.azimuth + 360) % 360, alt: hz.altitude };
}

function Label({ children, style }: { children: React.ReactNode; style?: any }) { return <Text style={[s.label, style]}>{children}</Text>; }
function Button({ title, onPress, quiet = false, icon }: { title: string; onPress: () => void; quiet?: boolean; icon?: string }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [s.button, quiet && s.buttonQuiet, pressed && { opacity: 0.72 }]}><Text style={s.buttonIcon}>{icon}</Text><Text style={[s.buttonText, quiet && { color: C.paper }]}>{title}</Text></Pressable>;
}

function SkyInstrument({ selected, date, lat, lon, onSelect }: { selected: Target; date: Date; lat: number; lon: number; onSelect?: (t: Target) => void }) {
  const side = Math.min(width - 36, 372); const cx = side / 2; const cy = side / 2; const radius = side * 0.41;
  const plotted = targets.filter(t => t.body || t.ra !== undefined).map(t => ({ target: t, ...coordinates(t, date, lat, lon) })).filter(p => p.alt > 0);
  // Azimuthal equidistant sky projection: horizon at the rim, zenith at the center.
  const xy = (az: number, alt: number) => { const r = radius * (1 - Math.max(0, Math.min(90, alt)) / 90); const a = (az - 90) * Math.PI / 180; return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }; };
  const selectedPosition = coordinates(selected, date, lat, lon);
  return <View style={{ alignItems: 'center' }}>
    <Svg width={side} height={side} viewBox={`0 0 ${side} ${side}`}>
      {[0.4, 0.7, 1].map((f, i) => <Circle key={i} cx={cx} cy={cy} r={radius * f} fill="none" stroke={C.line} strokeWidth={1} strokeDasharray={i === 0 ? '2 5' : undefined} />)}
      <Circle cx={cx} cy={cy} r={3} fill={C.mint} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((az, i) => { const p = xy(az, 0); return <SvgText key={az} x={p.x} y={p.y + 4} fill={C.muted} fontSize="10" textAnchor="middle">{['N','NE','E','SE','S','SW','W','NW'][i]}</SvgText>; })}
      <Path d={`M ${cx - radius * .72} ${cy + radius * .69} Q ${cx} ${cy + radius * .96} ${cx + radius * .7} ${cy + radius * .7}`} fill="none" stroke={C.dim} strokeWidth={2} />
      {plotted.map(({ target, az, alt }) => { const p = xy(az, alt); const active = target.id === selected.id; return <Circle key={`dot-${target.id}`} cx={p.x} cy={p.y} r={active ? 7 : 4} fill={active ? C.gold : C.mint} stroke={C.night} strokeWidth={2} onPress={() => onSelect?.(target)} />; })}
      <SvgText x={cx} y={cy + radius * .86} fill={C.dim} fontSize="8" textAnchor="middle">지평선</SvgText>
    </Svg>
    <View style={s.chartCaption}><View><Text style={s.chartName}>{selected.name}</Text><Text style={s.chartSub}>{selectedPosition.alt > 0 ? `${compass(selectedPosition.az)}쪽 · 고도 ${Math.round(selectedPosition.alt)}°` : '현재 지평선 아래'}</Text></View><View style={s.azBadge}><Text style={s.azNum}>{Math.round(selectedPosition.az)}°</Text><Text style={s.azLabel}>방위각</Text></View></View>
  </View>;
}

type AppState = {
  selected: Target; setSelected: (target: Target) => void;
  query: string; setQuery: (query: string) => void;
  locIndex: number; setLocIndex: (index: number) => void;
  coords: { latitude: number; longitude: number } | null;
  setCoords: (value: { latitude: number; longitude: number } | null) => void;
  locationText: string; setLocationText: (value: string) => void;
  now: Date; cameraPermission: ReturnType<typeof useCameraPermissions>[0];
  requestCamera: ReturnType<typeof useCameraPermissions>[1];
  cameraOn: boolean; setCameraOn: (value: boolean) => void;
  heading: number | null; headingAccuracy: number | null;
  pitch: number | null; motionEnabled: boolean; setMotionEnabled: (value: boolean) => void;
  locationAccuracy: number | null; locationState: 'loading' | 'live' | 'manual' | 'denied' | 'error';
  setLocationAccuracy: (value: number | null) => void; setLocationState: (value: AppState['locationState']) => void;
  setManualLocation: (value: boolean) => void;
  pitchReference: number | null; setPitchReference: (value: number | null) => void;
};
const AppContext = createContext<AppState | null>(null);

export function AstraMapProvider({ children }: { children: React.ReactNode }) {
  const [selected, setSelected] = useState<Target>(targets[0]);
  const [query, setQuery] = useState('');
  const [locIndex, setLocIndex] = useState(0);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationText, setLocationText] = useState('청주시');
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [locationState, setLocationState] = useState<AppState['locationState']>('loading');
  const manualLocation = useRef(false);
  const [now, setNow] = useState(new Date());
  const [cameraPermission, requestCamera] = useCameraPermissions();
  const [cameraOn, setCameraOn] = useState(false);
  const [heading, setHeading] = useState<number | null>(null);
  const [headingAccuracy, setHeadingAccuracy] = useState<number | null>(null);
  const [pitch, setPitch] = useState<number | null>(null);
  const [pitchReference, setPitchReference] = useState<number | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(false);

  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    let positionSubscription: Location.LocationSubscription | undefined;
    let active = true;
    const start = async () => {
      try {
        let permission = await Location.getForegroundPermissionsAsync();
        if (permission.status === 'undetermined') permission = await Location.requestForegroundPermissionsAsync();
        if (!active || manualLocation.current) return;
        if (!permission.granted) { setLocationState('denied'); return; }
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        if (!active || manualLocation.current) return;
        setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        setLocationAccuracy(position.coords.accuracy);
        setLocationText('현재 위치'); setLocationState('live');
        positionSubscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 15000, distanceInterval: 20 }, update => {
          if (!manualLocation.current) setCoords({ latitude: update.coords.latitude, longitude: update.coords.longitude });
          if (manualLocation.current) return;
          setLocationAccuracy(update.coords.accuracy); setLocationText('현재 위치'); setLocationState('live');
        });
      } catch { if (active) setLocationState('error'); }
    };
    void start();
    return () => { active = false; positionSubscription?.remove(); };
  }, []);
  useEffect(() => {
    if (!motionEnabled) { setHeading(null); return; }
    DeviceMotion.setUpdateInterval(250);
    const motionSubscription = DeviceMotion.addListener(event => {
      const beta = event.rotation?.beta;
      if (typeof beta === 'number') setPitch(beta * 180 / Math.PI);
    });
    let headingSubscription: Location.LocationSubscription | undefined;
    void Location.watchHeadingAsync(result => {
      const value = result.trueHeading >= 0 ? result.trueHeading : result.magHeading;
      setHeading(((value % 360) + 360) % 360);
      setHeadingAccuracy(result.accuracy >= 0 ? result.accuracy : null);
    }).then(subscription => { headingSubscription = subscription; }).catch(() => { setHeading(null); });
    return () => { motionSubscription.remove(); headingSubscription?.remove(); };
  }, [motionEnabled]);

  return <AppContext.Provider value={{ selected, setSelected, query, setQuery, locIndex, setLocIndex, coords, setCoords, locationText, setLocationText, now, cameraPermission, requestCamera, cameraOn, setCameraOn, heading, headingAccuracy, pitch, motionEnabled, setMotionEnabled, locationAccuracy, locationState, setLocationAccuracy, setLocationState, setManualLocation: value => { manualLocation.current = value; }, pitchReference, setPitchReference }}>{children}</AppContext.Provider>;
}

export function AppScreen({ tab }: { tab: Tab }) {
  const state = useContext(AppContext);
  if (!state) throw new Error('AppScreen must be rendered inside AstraMapProvider.');
  const router = useRouter();
  const { selected, setSelected, query, setQuery, locIndex, setLocIndex, coords, setCoords, locationText, setLocationText, now, cameraPermission, requestCamera, cameraOn, setCameraOn, heading, headingAccuracy, pitch, motionEnabled, setMotionEnabled, locationAccuracy, locationState, setLocationAccuracy, setLocationState, setManualLocation, pitchReference, setPitchReference } = state;
  useFocusEffect(useCallback(() => {
    if (tab !== 'sky') { setCameraOn(false); setMotionEnabled(false); }
  }, [tab, setCameraOn, setMotionEnabled]));

  const latitude = coords?.latitude ?? locations[locIndex].lat;
  const longitude = coords?.longitude ?? locations[locIndex].lon;
  const visibleTargets = useMemo(() => targets.filter(t => `${t.name} ${t.english} ${t.kind}`.toLowerCase().includes(query.toLowerCase())), [query]);
  const current = coordinates(selected, now, latitude, longitude);
  const bearingDelta = heading === null ? 0 : ((current.az - heading + 540) % 360) - 180;
  const markerX = Math.max(7, Math.min(93, 50 + bearingDelta * (100 / 60)));
  const pitchDelta = pitch !== null && pitchReference !== null ? pitch - pitchReference : 0;
  const markerY = Math.max(18, Math.min(78, 50 - (current.alt - pitchDelta) * (100 / 60)));
  const openAR = async () => {
    if (!cameraPermission?.granted) {
      const result = await requestCamera();
      if (!result.granted) { Alert.alert('카메라 권한이 필요해요', '설정에서 카메라 접근을 허용하면 AR 화면을 사용할 수 있어요.'); return; }
    }
    router.navigate('/sky'); setCameraOn(true); setMotionEnabled(true);
  };
  const locate = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) { setLocationState('denied'); Alert.alert('위치 권한이 꺼져 있어요', '도시를 직접 선택해도 사용할 수 있어요.'); return; }
      setManualLocation(false);
      setLocationState('loading');
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      setLocationAccuracy(position.coords.accuracy); setLocationText('현재 위치'); setLocationState('live'); router.navigate('/');
    } catch { setLocationState('error'); Alert.alert('위치를 가져오지 못했어요', '도시 위치를 사용해 계속할 수 있어요.'); }
  };
  const selectCity = (index: number) => { setManualLocation(true); setLocIndex(index); setCoords(null); setLocationAccuracy(null); setLocationState('manual'); setLocationText(locations[index].name); };

  return <SafeAreaView style={s.safe} edges={cameraOn ? ['top'] : ['top', 'bottom']}><StatusBar barStyle="light-content" />
    {cameraOn && tab === 'sky' ? <View style={s.cameraFull}>
      {cameraPermission?.granted ? <CameraView style={StyleSheet.absoluteFill} facing="back" /> : <View style={s.cameraUnavailable}><Text style={s.cameraGlyph}>◉</Text><Text style={s.cameraUnavailableText}>카메라 화면을 사용할 수 없어요</Text></View>}
      <View style={s.arTop}><Pressable onPress={() => { setCameraOn(false); setMotionEnabled(false); }}><Text style={s.arClose}>‹  하늘 지도로</Text></Pressable><View style={s.arPill}><View style={[s.liveDot, heading === null && { backgroundColor: C.coral }]} /><Text style={s.arPillText}>{heading === null ? '나침반 신호 대기 중' : `방위 ${Math.round(heading)}°${headingAccuracy !== null ? ` · ±${Math.round(headingAccuracy)}°` : ''}`}</Text></View></View>
      <View style={[s.arMark, { left: `${markerX}%`, top: `${markerY}%`, right: undefined, width: 130, marginLeft: -65 }]}><View style={s.arReticle}><View style={s.arDot} /></View><Text style={s.arObject}>{selected.name}</Text><Text style={s.arCoords}>{compass(current.az)} {Math.round(current.az)}° · 고도 {Math.round(current.alt)}°</Text></View>
      <View style={s.arBottom}><Pressable onPress={() => pitch !== null && setPitchReference(pitch)} style={s.calibrateButton}><Text style={s.targetChipText}>수평 보정</Text></Pressable><Text style={s.arNotice}>나침반 방위와 기기 기울기를 이용한 예상 표식입니다. 수평 보정 후에도 센서·카메라 화각 오차가 있을 수 있으며 건물 가림은 판정하지 않습니다.</Text><Pressable style={s.targetChip} onPress={() => router.navigate('/catalog')}><Text style={s.targetChipText}>대상 변경  ·  {selected.name}  ↗</Text></Pressable></View>
    </View> : <>
      <View style={s.header}><View><Text style={s.brand}>ASTRAMAP <Text style={s.brandMark}>✳</Text></Text><Text style={s.headerMeta}>도시의 하늘을 읽는 관측 도구</Text></View><Pressable style={s.locationChip} onPress={() => router.navigate('/settings')}><Text style={s.locationPin}>⌖</Text><Text style={s.locationText}>{locationText}</Text><Text style={s.chev}>⌄</Text></Pressable></View>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {tab === 'home' && <>
          <View style={s.homeIntro}><View><Label>관측 노트  /  {now.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short' })}</Label><Text style={s.h1}>오늘의 하늘</Text></View><Text style={s.clock}>{hour(now)}<Text style={s.clockZone}> KST</Text></Text></View>
          <View style={s.homeTargetSection}>
            <View style={s.homeTargetHead}><Label>빠른 선택</Label><Text style={s.homeTargetHint}>천체 {targets.length}개</Text></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.homeTargetList}>
              {targets.map(t => {
                const active = selected.id === t.id;
                return <Pressable key={t.id} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setSelected(t)} style={[s.homeTargetChip, active && s.homeTargetChipActive]}>
                  <View style={[s.homeTargetIcon, active && s.homeTargetIconActive]}>{artwork[t.id] ? <Image source={artwork[t.id]} style={s.homeTargetArtwork} /> : <Text style={s.homeTargetGlyph}>{t.id === 'moon' ? '◔' : t.ra !== undefined ? '✦' : '•'}</Text>}</View>
                  <Text style={[s.homeTargetName, active && s.homeTargetNameActive]}>{t.name}</Text>
                </Pressable>;
              })}
            </ScrollView>
          </View>
          <ImageBackground source={require('./assets/astramap/cheongju-horizon.webp')} imageStyle={s.horizonImage} style={s.homeScene}><View style={s.horizonVeil}><View style={s.chartEyebrow}><Text style={s.eyebrow}>실시간 천구</Text><Text style={s.eyebrowRight}>북쪽 기준 · 현재 시각</Text></View><SkyInstrument selected={selected} date={now} lat={latitude} lon={longitude} onSelect={setSelected} /></View></ImageBackground>
          <View style={s.actionRow}><Button title="하늘 지도" icon="⌖" onPress={() => { setCameraOn(false); router.navigate('/sky'); }} /><Button title="카메라 AR" icon="◉" quiet onPress={openAR} /></View>
          <View style={s.sectionHead}><View><Label>SELECTED OBJECT</Label><Text style={s.sectionTitle}>선택한 천체</Text></View><Pressable onPress={() => router.navigate('/catalog')}><Text style={s.link}>도감 전체 ↗</Text></Pressable></View>
          <Pressable style={s.featureCard} onPress={() => router.navigate('/catalog')}><View style={s.featureOrbit}><View style={s.orbit1} /><View style={s.orbit2} />{artwork[selected.id] ? <Image source={artwork[selected.id]} style={s.objectArtwork} /> : <View style={s.planet} />}</View><View style={s.featureText}><Label>{selected.kind}  ·  {selected.english}</Label><Text style={s.featureName}>{selected.name}</Text><Text style={s.featureDescription}>{selected.tip}</Text><Text style={s.featureStat}>{selected.magnitude}  ·  {compass(current.az)} {Math.round(current.az)}°</Text></View><Text style={s.cardArrow}>↗</Text></Pressable>
          <View style={s.sectionHead}><View><Label>QUICK LOOK</Label><Text style={s.sectionTitle}>지금 볼 수 있는 천체</Text></View></View>
          {targets.slice(0, 5).map(t => { const p = coordinates(t, now, latitude, longitude); return <Pressable key={t.id} style={s.targetRow} onPress={() => setSelected(t)}><View style={s.rowGlyph}><Text style={s.rowGlyphText}>{t.id === 'moon' ? '◔' : t.ra ? '✦' : '•'}</Text></View><View style={s.rowCopy}><Text style={s.rowName}>{t.name}</Text><Text style={s.rowSub}>{t.kind} · {t.tip}</Text></View><Text style={s.rowDirection}>{p.alt > 0 ? `${compass(p.az)} ${Math.round(p.alt)}°` : '지평선 아래'}</Text></Pressable>; })}
          <View style={s.disclaimer}><Text style={s.disclaimerMark}>i</Text><Text style={s.disclaimerText}>계산 위치는 관측 좌표와 시각에 따라 갱신됩니다. 구름, 건물, 주변 조명은 자동으로 판별하지 않아요.</Text></View>
        </>}
        {tab === 'sky' && <><View style={s.pageHeading}><Label>FIELD VIEW  /  {locationText}</Label><Text style={s.h1}>하늘 지도</Text><Text style={s.subhead}>기기의 현재 위치와 시각으로 보는 천구</Text></View><View style={s.heroChart}><View style={s.chartEyebrow}><Text style={s.eyebrow}>천구 투영</Text><Text style={s.eyebrowRight}>{hour(now)} · KST</Text></View><SkyInstrument selected={selected} date={now} lat={latitude} lon={longitude} onSelect={setSelected} /></View><View style={s.selectedPanel}><Label>선택한 천체</Label><Text style={s.selectedName}>{selected.name} <Text style={s.selectedEnglish}>{selected.english}</Text></Text><Text style={s.selectedBody}>{selected.tip}</Text><Text style={s.selectedPosition}>방위각 {current.az.toFixed(1)}°  /  고도 {current.alt.toFixed(1)}°  /  {current.alt > 0 ? '지평선 위' : '지평선 아래'}</Text></View><Button title={cameraOn ? '하늘 지도 보기' : '카메라 AR로 찾기'} icon="◉" quiet onPress={cameraOn ? () => setCameraOn(false) : openAR} /></>}
        {tab === 'catalog' && <><View style={s.pageHeading}><Label>CELESTIAL ATLAS  /  {targets.length} QUICK TARGETS</Label><Text style={s.h1}>천체 도감</Text><Text style={s.subhead}>먼저 찾기 쉬운 천체부터 살펴보세요.</Text></View><View style={s.searchBox}><Text style={s.searchIcon}>⌕</Text><TextInput value={query} onChangeText={setQuery} placeholder="이름 또는 영문명 검색" placeholderTextColor={C.dim} style={s.searchInput} autoCapitalize="none" /></View><View style={s.filterRow}><Text style={s.filterOn}>전체</Text><Text style={s.filterText}>태양계</Text><Text style={s.filterText}>항성</Text><Text style={s.filterText}>즐겨찾기</Text></View>{visibleTargets.map(t => { const p = coordinates(t, now, latitude, longitude); return <Pressable key={t.id} style={[s.catalogCard, selected.id === t.id && s.catalogSelected]} onPress={() => setSelected(t)}><View style={s.catalogSymbol}>{artwork[t.id] ? <Image source={artwork[t.id]} style={s.catalogArtwork} /> : <Text style={s.catalogSymbolText}>{t.ra ? '✦' : '○'}</Text>}</View><View style={{ flex: 1 }}><Text style={s.catalogName}>{t.name}</Text><Text style={s.catalogEnglish}>{t.english} · {t.kind}</Text><Text style={s.catalogTip}>{t.tip}</Text></View><View style={s.catalogRight}><Text style={s.catalogMag}>{t.magnitude}</Text><Text style={s.catalogAlt}>{p.alt > 0 ? `${compass(p.az)} · ${Math.round(p.alt)}°` : '지평선 아래'}</Text></View></Pressable>; })}<Text style={s.catalogFootnote}>현재 앱에 연결된 관측 위치 계산 대상입니다. 도감 전체 항성 데이터는 출처 및 배포 조건 검토 후 순차 연동합니다.</Text></>}
        {tab === 'settings' && <><View style={s.pageHeading}><Label>OBSERVATORY SETUP</Label><Text style={s.h1}>관측 설정</Text><Text style={s.subhead}>위치와 기기 센서 상태를 확인할 수 있어요.</Text></View><View style={s.settingsCard}><Label>관측 위치</Label><Text style={s.settingsTitle}>{locationText}</Text><Text style={s.settingsCopy}>{locationState === 'live' ? `GPS 좌표 ${latitude.toFixed(5)}, ${longitude.toFixed(5)}${locationAccuracy !== null ? ` · 정확도 약 ${Math.round(locationAccuracy)}m` : ''}` : locationState === 'loading' ? '현재 위치를 확인하는 중입니다.' : locationState === 'denied' ? '위치 권한이 없어 선택한 도시 좌표를 사용합니다.' : 'GPS를 읽지 못해 선택한 도시 좌표를 사용합니다.'}</Text><Pressable style={s.permissionButton} onPress={locate}><Text style={s.permissionButtonText}>현재 위치 다시 찾기  ↗</Text></Pressable>{locations.map((city, i) => <Pressable key={city.name} style={s.cityRow} onPress={() => selectCity(i)}><Text style={[s.cityName, locationState === 'manual' && i === locIndex && { color: C.acid }]}>{city.name}</Text><Text style={s.cityCoord}>{city.lat.toFixed(3)}°N  {city.lon.toFixed(3)}°E</Text><Text style={s.cityCheck}>{locationState === 'manual' && i === locIndex ? '✓' : ''}</Text></Pressable>)}</View><View style={s.settingsCard}><Label>기기 센서</Label><Text style={s.settingsTitle}>AR 방향 표시</Text><Text style={s.settingsCopy}>AR에서는 절대 방위가 있는 나침반과 기기 기울기를 사용합니다. 자력계 간섭과 카메라 화각 때문에 보정이 필요할 수 있어요.</Text><Text style={s.settingsCopy}>방위 센서: {heading === null ? '카메라 AR 화면에서 측정' : `${Math.round(heading)}°`}</Text></View><View style={s.settingsCard}><Label>앱 정보</Label><Text style={s.settingsTitle}>AstraMap · 모바일</Text><Text style={s.settingsCopy}>천체 좌표는 Astronomy Engine으로 계산합니다. 날씨 API와 건물 차폐 판정은 아직 연결되지 않았어요.</Text></View><View style={s.disclaimer}><Text style={s.disclaimerMark}>i</Text><Text style={s.disclaimerText}>수록 데이터는 개발용입니다. 공개 배포 전 천체 명칭·도감 문구·별자리 그림의 출처 및 이용 조건 확인이 필요합니다.</Text></View></>}
      </ScrollView>
    </>}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.ink }, scroll: { paddingHorizontal: 18, paddingBottom: 36 },
  header: { minHeight: 68, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: C.line },
  brand: { color: C.paper, fontSize: 18, letterSpacing: 2.2, fontWeight: '800' }, brandMark: { color: C.acid }, headerMeta: { color: C.dim, fontSize: 10, letterSpacing: 0.3, marginTop: 3 }, locationChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderColor: C.line, borderWidth: 1, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 8 }, locationPin: { color: C.mint, fontSize: 15 }, locationText: { color: C.paper, fontSize: 12 }, chev: { color: C.muted, marginLeft: 2 },
  homeIntro: { marginTop: 24, marginBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }, label: { color: C.mint, fontSize: 9, letterSpacing: 1.8, fontWeight: '700' }, h1: { color: C.paper, fontSize: 32, fontWeight: '700', letterSpacing: -1.1, marginTop: 5 }, clock: { color: C.paper, fontSize: 20, fontVariant: ['tabular-nums'] }, clockZone: { color: C.dim, fontSize: 9, letterSpacing: 1 },
  homeTargetSection: { marginBottom: 12 }, homeTargetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, paddingHorizontal: 1 }, homeTargetHint: { color: C.dim, fontSize: 10 }, homeTargetList: { gap: 8, paddingRight: 18 }, homeTargetChip: { minWidth: 70, height: 70, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: C.night, borderColor: C.line, borderWidth: 1, borderRadius: 10, paddingHorizontal: 9 }, homeTargetChipActive: { backgroundColor: '#262A32', borderColor: C.mint }, homeTargetIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: C.raised }, homeTargetIconActive: { backgroundColor: '#3B3A34' }, homeTargetArtwork: { width: 28, height: 28, resizeMode: 'contain' }, homeTargetGlyph: { color: C.mint, fontSize: 17 }, homeTargetName: { color: C.muted, fontSize: 10, fontWeight: '600' }, homeTargetNameActive: { color: C.paper },
  heroChart: { backgroundColor: C.night, borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 9, paddingTop: 14, paddingBottom: 8 }, homeScene: { marginHorizontal: -18, minHeight: 370, marginTop: 2, marginBottom: 8, overflow: 'hidden', backgroundColor: C.night }, horizonImage: { resizeMode: 'cover', opacity: 0.74 }, horizonVeil: { minHeight: 370, paddingHorizontal: 9, paddingTop: 14, paddingBottom: 8, backgroundColor: '#090D1770' }, chartEyebrow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 8, marginBottom: 2 }, eyebrow: { color: C.mint, fontSize: 9, letterSpacing: 1.5, fontWeight: '700' }, eyebrowRight: { color: C.dim, fontSize: 9, letterSpacing: 0.4 }, chartCaption: { width: '100%', marginTop: -2, paddingHorizontal: 14, paddingBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, chartName: { color: C.paper, fontSize: 17, fontWeight: '700' }, chartSub: { color: C.muted, fontSize: 11, marginTop: 4 }, azBadge: { alignItems: 'flex-end' }, azNum: { color: C.acid, fontSize: 19, fontVariant: ['tabular-nums'] }, azLabel: { color: C.dim, fontSize: 9, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 9, marginTop: 12 }, button: { minHeight: 48, flex: 1, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7, borderRadius: 11 }, buttonQuiet: { backgroundColor: C.raised, borderWidth: 1, borderColor: C.line }, buttonIcon: { color: C.ink, fontSize: 15, fontWeight: '700' }, buttonText: { color: C.ink, fontSize: 12, fontWeight: '800', letterSpacing: 0.2 },
  sectionHead: { marginTop: 27, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }, sectionTitle: { color: C.paper, fontSize: 18, fontWeight: '700', marginTop: 5 }, link: { color: C.acid, fontSize: 11, marginBottom: 2 }, featureCard: { minHeight: 145, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 11, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' }, featureOrbit: { height: 102, width: 102, alignItems: 'center', justifyContent: 'center' }, orbit1: { position: 'absolute', width: 88, height: 88, borderWidth: 1, borderColor: '#46536C', borderRadius: 60 }, orbit2: { position: 'absolute', width: 65, height: 65, borderWidth: 1, borderColor: '#29344B', borderRadius: 60 }, planet: { width: 37, height: 37, borderRadius: 30, backgroundColor: C.gold, opacity: 0.9 }, objectArtwork: { width: 70, height: 70, resizeMode: 'contain' }, featureText: { flex: 1 }, featureName: { color: C.paper, fontSize: 25, fontWeight: '700', marginTop: 3 }, featureDescription: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 5 }, featureStat: { color: C.acid, fontSize: 10, marginTop: 7 }, cardArrow: { position: 'absolute', top: 12, right: 12, color: C.dim, fontSize: 15 },
  targetRow: { minHeight: 61, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: C.line, gap: 11 }, rowGlyph: { height: 34, width: 34, borderRadius: 20, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' }, rowGlyphText: { color: C.acid, fontSize: 18 }, rowCopy: { flex: 1 }, rowName: { color: C.paper, fontSize: 13, fontWeight: '700' }, rowSub: { color: C.dim, fontSize: 9, marginTop: 3 }, rowDirection: { color: C.mint, fontSize: 10, fontVariant: ['tabular-nums'] }, disclaimer: { flexDirection: 'row', gap: 9, alignItems: 'flex-start', backgroundColor: '#1A272D', borderLeftWidth: 2, borderColor: C.dim, padding: 12, marginTop: 18, marginBottom: 4 }, disclaimerMark: { color: C.gold, fontWeight: '700', fontSize: 12 }, disclaimerText: { color: C.muted, fontSize: 10, lineHeight: 16, flex: 1 },
  pageHeading: { marginTop: 26, marginBottom: 18 }, subhead: { color: C.muted, fontSize: 12, marginTop: 6 }, selectedPanel: { padding: 16, marginTop: 14, backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 4 }, selectedName: { color: C.paper, fontSize: 22, fontWeight: '700', marginTop: 7 }, selectedEnglish: { color: C.dim, fontSize: 12, fontWeight: '400' }, selectedBody: { color: C.muted, fontSize: 12, lineHeight: 19, marginTop: 8 }, selectedPosition: { color: C.acid, fontSize: 11, marginTop: 14 },
  searchBox: { flexDirection: 'row', alignItems: 'center', height: 46, borderWidth: 1, borderColor: C.line, backgroundColor: C.night, paddingHorizontal: 12, marginBottom: 12, borderRadius: 9 }, searchIcon: { color: C.mint, fontSize: 22, marginRight: 9 }, searchInput: { flex: 1, color: C.paper, fontSize: 13, paddingVertical: 0 }, filterRow: { flexDirection: 'row', gap: 18, marginBottom: 14 }, filterOn: { color: C.acid, fontSize: 10, fontWeight: '700' }, filterText: { color: C.dim, fontSize: 10 }, catalogCard: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 13, paddingHorizontal: 10, marginBottom: 7, backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 11 }, catalogSelected: { borderColor: C.mint }, catalogSymbol: { height: 50, width: 50, borderRadius: 30, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, catalogArtwork: { width: 48, height: 48, resizeMode: 'contain' }, catalogSymbolText: { color: C.gold, fontSize: 20 }, catalogName: { color: C.paper, fontSize: 14, fontWeight: '700' }, catalogEnglish: { color: C.mint, fontSize: 9, marginTop: 2 }, catalogTip: { color: C.dim, fontSize: 9, lineHeight: 13, marginTop: 5, flexShrink: 1 }, catalogRight: { alignItems: 'flex-end', maxWidth: 82 }, catalogMag: { color: C.muted, fontSize: 9 }, catalogAlt: { color: C.acid, fontSize: 9, marginTop: 6 }, catalogFootnote: { color: C.dim, fontSize: 10, lineHeight: 16, marginTop: 12 },
  settingsCard: { backgroundColor: C.night, borderColor: C.line, borderWidth: 1, padding: 15, marginBottom: 11, borderRadius: 3 }, settingsTitle: { color: C.paper, fontSize: 17, fontWeight: '700', marginTop: 8 }, settingsCopy: { color: C.muted, fontSize: 11, lineHeight: 17, marginTop: 6 }, permissionButton: { marginTop: 12, minHeight: 38, justifyContent: 'center', paddingHorizontal: 11, backgroundColor: C.raised, alignSelf: 'flex-start' }, permissionButtonText: { color: C.acid, fontSize: 11, fontWeight: '700' }, cityRow: { paddingVertical: 10, borderTopWidth: 1, borderColor: C.line, marginTop: 8, flexDirection: 'row', alignItems: 'center' }, cityName: { color: C.paper, fontSize: 12, flex: 1 }, cityCoord: { color: C.dim, fontSize: 9, fontVariant: ['tabular-nums'] }, cityCheck: { color: C.acid, marginLeft: 9, width: 14, textAlign: 'right' },
  cameraFull: { flex: 1, backgroundColor: C.ink }, cameraUnavailable: { ...StyleSheet.absoluteFill, backgroundColor: C.night, alignItems: 'center', justifyContent: 'center' }, cameraGlyph: { color: C.mint, fontSize: 48 }, cameraUnavailableText: { color: C.paper, marginTop: 12 }, arTop: { position: 'absolute', top: 12, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, arClose: { color: C.paper, fontSize: 14, backgroundColor: '#090D17CC', overflow: 'hidden', padding: 10, borderRadius: 8 }, arPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#090D17CC', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 18 }, liveDot: { height: 6, width: 6, borderRadius: 5, backgroundColor: C.acid }, arPillText: { color: C.paper, fontSize: 10 }, arMark: { position: 'absolute', top: '43%', left: 0, right: 0, alignItems: 'center' }, arReticle: { width: 56, height: 56, borderRadius: 30, borderWidth: 1, borderColor: C.acid, alignItems: 'center', justifyContent: 'center' }, arDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.acid }, arObject: { color: C.paper, fontSize: 19, fontWeight: '700', marginTop: 10 }, arCoords: { color: C.acid, fontSize: 11, marginTop: 3 }, arBottom: { position: 'absolute', left: 16, right: 16, bottom: 18 }, calibrateButton: { alignSelf: 'flex-start', backgroundColor: '#090D17CC', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 8, marginBottom: 8 }, arNotice: { color: C.paper, fontSize: 10, lineHeight: 16, backgroundColor: '#090D17CC', padding: 11, borderRadius: 8 }, targetChip: { alignSelf: 'center', backgroundColor: '#090D17CC', paddingHorizontal: 15, paddingVertical: 10, marginTop: 10, borderRadius: 20 }, targetChipText: { color: C.paper, fontSize: 11 },
});
