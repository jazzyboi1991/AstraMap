# 다중성 항성명 대조

한국천문연구원 역서의 HR 번호, IAU WGSN 목록의 HR·HIP 항목을 다시 비교했다. 아래는 번호 및 이름 수준의 확인이다.

| 항성명 | HR | HIP | 결과 |
|---|---:|---:|---|
| 카펠라 | 1708 | 24608 | 역서 HR과 IAU 목록 일치 |
| 카스토르 | 2891 | 36850 | 역서 HR과 IAU 목록 일치 |
| 시리우스 | 2491 | 32349 | 역서 HR과 IAU 목록 일치 |
| 안타레스 | 6134 | 80763 | 역서 HR과 IAU 목록 일치 |

역서와 IAU 검색 표는 위 HR과 명칭의 연결을 지원한다. HIP는 기존 IAU 원본 표에서 확인했다. 해당 자료의 표기만으로 각 항성계에서 IAU 고유명이 지정하는 세부 구성원과 Hipparcos의 측정 대상이 동일한지 확정할 수 없다. 따라서 기존 `복수성 구성원 확인 필요`를 유지하며, 계 단위 검색 표식에 활용하는 것과 개별 구성원 식별을 구분한다.

- https://www.iau.org/static/science/scientific_bodies/working_groups/280/WGSN_bulletin2.pdf
- https://www.iau.org/static/science/scientific_bodies/working_groups/280/WGSN_bulletin1.pdf
- https://astro.kasi.re.kr/file/astro_almanac_pdf/20260325110341610.pdf

한국어 별칭은 `korean_star_aliases.csv`에 개별 출처와 함께 기록했다. 이름 표기와 고유명에 관한 출처의 재배포 조건은 추가 확인이 필요하다.

## 구성원 추가 확인 (2026-12-05)

IAU 별 이름 보관 목록에는 시리우스 HR 2491의 구성원 A, 카펠라 HR 1708의 구성원 Aa, 안타레스 HR 6134의 구성원 A가 명시되어 있다. 출처: https://iauarchive.eso.org/public/themes/naming_stars/ . 이 구성원 표기는 IAU 이름의 대상이며, 기존 Hipparcos 항목이 측정에서 어느 구성요소를 나타내는지 독립적으로 검증한 것은 아니다.

카스토르는 IAU WGSN 공보에서 HR 2891과 연결되는 것은 확인했으나 https://www.iau.org/static/science/scientific_bodies/working_groups/280/WGSN_bulletin2.pdf , IAU 1차 자료에서 구성원 표기를 이 작업에서 확인하지 못했다. 4건 모두 별도의 HIP 구성원 대조는 미완료다.

한국천문학회 용어검색에서 Vega의 검색값 `직녀성`을 별칭으로 확인했다. 한국천문연구원 2021 역서에 베텔게우스 표기가 있음을 추가 확인했다.

추가 확인: IAU 보관 목록에 카스토르 HR 2891의 고유명 대상이 Aa로 표기되어 있다: https://iauarchive.eso.org/public/themes/naming_stars/ . 이로써 네 고유명의 대상 구성원은 확인했지만, 기존 Hipparcos 측정 대상과의 세부 대응은 여전히 미확인이다.

## Hipparcos 원본 필드 조사 (2026-12-06)

`hip_main.dat`의 H55(CCDM), H58(Ncomp), H59(MultFlag), H62(m_HIP)를 추출했다. 자세한 의미는 Hipparcos 원본 `ReadMe` 및 ESA의 다중성 해설에 따른다: https://hipparcos-tools.cosmos.esa.int/pstex/sect2_03.pdf

| 천체 | HIP | Ncomp | H59 | H62 | IAU 고유명 대상 |
|---|---:|---:|---|---|---|
| 카펠라 | 24608 | 1 | O | 빈값 | Aa |
| 카스토르 | 36850 | 2 | C | AB | Aa |
| 시리우스 | 32349 | 1 | O | 빈값 | A |
| 안타레스 | 80763 | 1 | X | 빈값 | A |

카스토르 주성 A의 SIMBAD 레코드는 `HIP 36850A`와 `HR 2891`을 함께 표기한다: https://simbad.cds.unistra.fr/simbad/sim-id?ident=name+castor+a . 한편 본 Hipparcos 주 목록 항목의 H62는 `AB`다. 이 때문에 주 목록의 위치·밝기를 IAU 고유명 대상 Aa 단일 구성원의 측정이라고 단정하지 않는다. 나머지 세 항목도 H62가 비어 있어 이 값만으로 해당 세부 구성원의 천체 측정값임을 확정할 수 없다. 앱에서는 계 단위 방향 표식으로 취급하고, 개별 구성원 정보를 제공하려면 원본 부속표 및 관측 기준을 추가 검토한다.

## 원본 다중성 부속표 확인 (2026-12-06)

VizieR의 I/239 배포본에서 구성원 해 `h_dm_com.dat.gz`, 궤도 해 `hip_dm_o.dat.gz`, 확률적 해 `hip_dm_x.dat.gz`를 확보했다. 필드 의미와 기준시각은 같은 배포본 `ReadMe`를 사용했다. 출처: https://vizier.cfa.harvard.edu/vizier/ftp/cats/I/239/ .

| HIP | 부속표 결과 | 판단 |
|---|---|---|
| 36850 카스토르 | 구성원 해에 A와 B 각각 존재. A의 Hp 1.934, B의 Hp 2.972, 둘 다 HIP 36850 | 구성원 수준 자료가 따로 존재하지만 A가 내부 구성원 Aa 자체라는 뜻은 아니다. Hp는 V등급이 아니다. |
| 24608 카펠라 | 궤도 해에 HIP 24608이 있고 광중심 궤도 장반경 필드가 존재 | 주 목록 값을 Aa 단독 측정으로 해석할 근거는 되지 않는다. |
| 32349 시리우스 | 궤도 해에 HIP 32349가 있고 광중심 궤도 장반경 필드가 존재 | 주 목록 값과 IAU의 A 성분이 완전히 동일한 측정이라는 결론은 보류한다. |
| 80763 안타레스 | 확률적 해에 HIP 80763이 존재 | 이 표에는 구성원별 해가 제시되지 않아 A 성분 식별 근거로 사용할 수 없다. |

해당 파일에서 HIP를 기준으로 찾은 결과다. 카스토르의 구성원 좌표는 J1991.25 ICRS이며, 구성원 해와 주 목록을 중복 천체로 표시하지 않도록 한다. 이름·시각·기준계가 같아도 관측값의 물리적 대상은 자동으로 같은 것으로 취급하지 않는다.

## 현행 이름표 전체 판정 규칙 적용 (2026-12-07)

IAU WGSN Bulletin No. 2는 이름 표기에서 구성원이 따로 명시되지 않으면 시각적으로 가장 밝은 구성원에 고유명을 부여하는 규칙을 설명한다. 현행 IAU 표의 Bayer ID에는 명시 구성원이 있는 11개 이름이 있어 표기를 그대로 보존했다. 다른 664개는 해당 기본 규칙을 의도 구성원 판정 기준으로 기록했다. [IAU WGSN Bulletin No. 2](https://www.iau.org/static/science/scientific_bodies/working_groups/280/WGSN_bulletin2.pdf)

이 규칙은 이름의 명명 대상을 일관되게 처리하지만, Gaia DR3/Hipparcos가 정확히 해당 하위 구성원을 개별 측정했음을 증명하지는 않는다. 현재 USNO WDS 요약본은 과거 IAU 표에 기록된 WDS 식별자와 대조 가능한 235개 항목에서 현재 구성 쌍 행을 제공한다. 이를 통해 쌍/다중계 구조를 이름별로 붙였지만 WDS 등급은 관측별 자료이고, Gaia source·광중심과 동일 구성원이라고 단정할 수 없다.

전체 675개 이름의 판정, 과거 IAU 구성원 근거, WDS 쌍 기록, Gaia 품질 판정과 위치 계산용 권장 자료원은 `named_star_component_resolution.csv`에 수록했다. Gaia 품질 선별을 통과한 157개 HIP에 대해서는 해당 대표 source 후보를 천구 방향 계산에 사용하고, 나머지는 Hipparcos를 유지한다. 모든 결과는 천체 식별을 HIP 계/광중심 수준으로 제한하고 구성원 미확정 상태를 명시한다. 세부 구성원별 마커가 필요해지는 경우에는 별도 분해 관측·궤도 자료를 확보해 대조해야 한다.

## 321개 후보의 이전 IAU 표와 대조 (2026-12-07)

핀란드 천문협회 Ursa가 보관한 이전 IAU 항성명 페이지 사본에서 449행의 구성원 및 WDS 번호를 추출해 현재 IAU 자료와 기존 Hipparcos 목록을 비교했다. 보관본: https://www.ursa.fi/ursa/jaostot/pikkuplan/tahdenpeitot/2022/tahdet/Naming%20Stars%20_%20IAU.html . 원본 사본은 `data/raw/astronomy/iau_wgsn/naming_stars_ursa_2022_snapshot.html`, 결과 321행은 `iau_historical_component_evidence.csv`다.

- 현재와 과거의 목록 식별자가 일치하고 좌표 차이가 5초각 이하인 행 중, 과거 자료에 구성원 표기가 명시된 항목은 158건이다. 이 숫자는 **이전 IAU 표의 이름 대상**에 대한 근거이며, 현재 명명 기준이나 Hipparcos 측정 대상이 동일하다는 증거가 아니다.
- 목록 식별자 표기가 서로 달라도 바이어 기호, 과거 WDS와 HIP CCDM 계 번호가 같고 두 표의 좌표가 5초각 이내인 6건은 보조 근거가 일치하는 것으로 분리했다. Acamar, Acrab, Acrux, Alula Australis, Diadem, Marsic이다. 다중성의 세부 구성원이나 측정 일치까지 확인된 것은 아니다.
- 142건은 이전 표에 구성원 글자가 없고, 7건은 식별자 표기가 달라 추가 확인이 필요하며, 7건은 식별자가 같아도 좌표 차이가 커서 보류했다. 1건은 이전 표에서 찾지 못했다. 빈 구성원은 단일성이나 A 구성원을 뜻하지 않는다.
- 전 범위에서 이전·현재 표의 좌표 차이가 5초각보다 큰 항목은 11건이다. 해당 항목의 수치와 HIP 주 목록 좌표는 `iau_coordinate_conflicts.csv`에 기록했다. 5초각은 자동 검토를 위한 선별 기준으로, 이 차이만으로 어느 자료가 옳은지 판정하거나 구성원 동일성을 확정하지 않는다. 기준시각·고유운동·원본의 실제 대상 등을 별도로 확인해야 한다.

예를 들어 과거 자료에서 Acrux는 Aa, HIP 주 목록은 AB로 표시된다. 두 값은 같은 구성원 단위가 아니다. 카스토르도 과거 IAU Aa와 HIP AB가 서로 다른 수준의 표기다. 현재 앱용 임시 목록의 위치와 `sky_positions.py`는 IAU 표의 좌표가 아니라 Hipparcos 주 목록 좌표를 사용한다. 다만 Hipparcos 자료 자체의 구성원 대응은 계속 확인이 필요하다.

재생성: `python3 scripts/build_component_evidence.py`. 대조는 HTML 사본에 있는 과거 표를 재처리하며 네트워크 조회를 하지 않는다. 현행 이름 및 구성원 정의와 원본별 이용 조건은 배포 전 별도 확인해야 한다.
