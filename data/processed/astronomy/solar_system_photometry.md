# 태양계 천체 겉보기 밝기·위상 산출 기준 (v1)

기준: 2026-12-09. 이 문서는 태양·달·행성의 대기권 밖 Johnson V 겉보기 등급과 조명 비율을 계산하기 위한 데이터·모델 선택이다. 실제 표시 결과는 관측 가능성이나 대기 소광을 뜻하지 않는다.

## 결정한 방법

- **위상·조명 비율:** v1 표시에는 geocentric 기준을 쓴다. 프로젝트 의존성인 Skyfield은 geocenter/SSB 기준 position에서 `phase_angle(Sun)`과 구형 천체 가정의 `fraction_illuminated(Sun)`을 제공한다. topocentric position에는 이 편의 메서드를 바로 쓸 수 없으므로, 추후 위치별 위상 보정이 필요하면 별도 벡터 계산으로 구현하고 검증한다.[3]
- **태양 V 등급:** NASA NSSDC의 기준값 V(1 AU) = −26.74를 사용하고, 실제 지구중심 태양 거리 `r`(AU)에 대해 역제곱 법칙으로 `mV = −26.74 + 5 log10(r)`를 적용한다.[5]
- **달 V 등급:** Schaefer의 평균 거리 기준 근사식은 `mV = −12.73 + 0.026|α| + 4×10⁻⁹α⁴` (α: 달의 위상각, 도)다.[4] v1 후보는 지구중심 달-태양 거리 `r`와 지구중심 달 거리 `Δ`를 적용한 자체 확장식 `mV = −12.73 + 0.026|α| + 4×10⁻⁹α⁴ + 5 log10(Δ/384400 km) + 5 log10(r/1 AU)`이다. 거리항은 역제곱 법칙에서 도출했다. 원식은 opposition effect와 월식 광량 저하를 모델링하지 않는다.[4] 정확한 보름달은 opposition effect로 외삽값보다 최대 약 35% 더 밝을 수 있다.[6] JPL Horizons도 위상각 <7°에서 magnitude가 약 0.12등급 어둡게 계산될 수 있다고 경고한다.[2] 근사값은 관측 가능 여부를 판정하는 데 쓰지 않는다.
- **행성 V 등급:** 현재 프로젝트 의존성인 Skyfield의 `skyfield.magnitudelib.planetary_magnitude()`를 사용한다. 이 함수는 Mallama & Hilton (2018)의 Johnson V 행성별 모델을 구현하고 거리·위상각 항을 계산한다. 입력은 geocentric position이다.[1][7] Skyfield의 알려진 제약을 그대로 처리한다: Saturn은 위상각 6.5° 초과 시 `nan`, Neptune은 2000년 이전 위상각 1.9° 초과 시 `nan`; Mars의 표면 회전 특징 항은 미구현으로 약 ±0.06등급 오차가 가능하다.[7]

## 입력·갱신·검증

- 시간은 timezone이 명시된 시각을 UTC/천체력 시간척도로 변환한다. 태양·달·행성의 geocentric state vector는 기존 `data/raw/astronomy/jpl_de440s/de440s.bsp`에서 계산하며, 하늘 지도 표식의 topocentric 방향은 별도 `src/sky_positions.py` 결과를 쓴다. `de440s.bsp`의 지원 날짜 범위를 벗어난 결과는 만들지 않는다.
- 계산은 사용자가 요청한 시각마다 로컬에서 수행한다. 실행 중 JPL API를 호출하거나 밝기 표를 매일 갱신하지 않는다. 행성 모델은 Skyfield 구현 버전에 종속된다. 현재 `requirements-astronomy.txt`의 `skyfield>=1.53,<2`는 범위 지정이지 정확한 잠금이 아니므로, 앱 빌드에 쓰는 정확한 버전을 기록하고 버전 변경 때 고정 검증 시각 집합을 다시 계산한다.
- Smoke test: Skyfield 1.55와 로컬 DE440s로 Mercury–Neptune 7개 행성의 V 등급·위상각·조명 비율과 달의 위상각·조명 비율이 계산되는 것을 확인했다. 이는 API/천체력 연결 확인일 뿐 JPL Horizons와의 정확도 검증은 아니다.
- 수치 검증 기준은 JPL Horizons Observer Table의 visual magnitude (#9)와 illuminated fraction (#10)이다.[2] 동일한 날짜·관측자·천체 중심·airless 설정을 맞춘다. Horizons가 유효 범위 밖에서 등급을 `n.a.`로 반환하거나 Saturn 고리·달 근접 보름 보정이 달라지는 경우는 비교표에 해당 한계를 기록하고 오차 판정에서 따로 다룬다.[2]
- 이 선택은 모델·필요 입력·출처·갱신 정책을 정한 것이다. 계산 코드, 표본 날짜의 수치 대조, 화면 표시 여부는 별도 구현·검증 과제이며, 단순 등급이나 조명 비율을 관측 성공 확률로 바꾸지 않는다.

## Sources

[1] https://arxiv.org/pdf/1808.01973 — Mallama & Hilton, Computing Apparent Planetary Magnitudes (2018)
[2] https://ssd.jpl.nasa.gov/horizons/manual.html — JPL Horizons System Manual
[3] https://rhodesmill.org/skyfield/api-position.html — Skyfield Position API
[4] https://www.uai.it/pianeti/wp-content/uploads/2021/03/ppr_Sch93-1.pdf — Schaefer, Astronomy and the Limits of Vision (1993)
[5] https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html — NASA NSSDC Sun Fact Sheet
[6] https://articles.adsabs.harvard.edu/pdf/1991PASP..103.1033K — Krisciunas & Schaefer, A Model for the Brightness of Moonlight (1991)
[7] https://github.com/skyfielders/python-skyfield/blob/master/skyfield/magnitudelib.py — Skyfield magnitudelib.py source
