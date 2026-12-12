# IAU 이름 천체 목록

`named_star_catalog_provisional.json`은 확보한 IAU WGSN 이름표 2026-12-07 스냅샷의 675개 이름을 각각 한 항목으로 담은 도감 개발용 목록이다. 생성 명령: 프로젝트 루트에서 `python3 scripts/build_named_star_catalog.py`. 원본의 이름·식별자를 보존하며, IAU 스냅샷이 바뀌면 항목 이름을 기반으로 한 `id`도 바뀔 수 있다.

## 수록 현황

- 675개 전체에 IAU 고유명과 원본의 식별자를 담았다. 그중 601개는 HIP 번호가 있고, 74개는 HIP가 없어 현재 목록에서 위치를 제공하지 않는다. 항목을 전부 일반 항성이나 육안 관측 대상으로 분류하지 않는다.
- 한국천문연구원 역서 또는 한국천문학회 용어검색으로 검토한 21개에 한국어 이름을 넣었다. 위키데이터 항목과 바이어 기호를 비교한 139개에는 위키데이터 한국어 표기를 보조 출처로 기록했고 플램스티드 번호 등으로 7개를 추가했다. 나머지 508개는 한국어 고유명 미확보 상태이며, 바이어 기호가 있으면 한국어 바이어 명칭과 영문 이름을, 없으면 영문 이름을 표시한다. 바이어 기호 일치가 세부 구성원 일치를 보증하거나 위키데이터 표기를 공식 한국어 표기로 확정하지는 않는다. 위키데이터 표기에는 고유명 대신 `오리온자리 카파`와 같은 바이어 표기도 포함된다.
- `bayer_name_ko`는 IAU 원본의 그리스 문자 바이어 기호와 기존 한국어 별자리명을 결합한다. 가령 `시리우스 (큰개자리 알파)`로 표시한다. 숫자가 붙은 기호는 번호를 보존한다. 기본 한국어 이름이 이미 바이어 명칭이면 중복을 피하고 영문 IAU 이름을 괄호에 덧붙인다. 바이어 기호가 없거나 지원하지 않는 형식인 경우 새 명칭을 만들지 않는다. 그리스 문자 읽기는 한국천문연구원 [하늘 길잡이](https://astro.kasi.re.kr/learning/pageView/5059)와 [역서 표](https://astro.kasi.re.kr/file/astro_almanac_pdf/20200624134708539.pdf#page=199)를 참고했으며, φ는 π의 파이와 구분해 화이로 표기한다. 이 명칭은 항성계나 세부 구성원을 구분하지 않을 수 있다.
- 리브레 위키에서 추출한 321개 한국어 표기는 `korean_name_candidate`에 출처와 함께 별도 보관한다. 그중 2개는 바이어 기호가 충돌하므로 `bayer_disagreement_do_not_use`로 표시한다. 후보 필드는 검색·기본 표시 이름으로 자동 사용하지 않는다. 이 필드는 CC BY-SA 3.0 표기와 원문 기여자 이력 등 조건을 검토해야 한다: https://librewiki.net/wiki/리브레_위키 .
- 보조 후보는 기본 표시·검색 대상으로 자동 포함하지 않는다. 별도 검토한 22개 미연결 이름의 검색 범위와 출처는 `special_star_search.json`, `STAR_SEARCH.md`에 있다. 구성원 및 이용 조건은 별도 확인해야 한다.
- Pulcherrima와 Izar는 HIP 72105를 공유하지만 각각의 IAU 이름 항목이다. 이름을 HIP 번호 하나로 합치거나 한 항목의 좌표가 개별 구성원의 측정임을 단정하지 않는다.

## 위치와 밝기

`hip_astrometry`는 Hipparcos 주 목록의 ICRS/J1991.25 좌표, 시차, 고유운동과 Johnson V 등급이다. 빈 필드는 `null`이다. `pm_ra_cosdec_mas_per_year`는 적경 고유운동에 cos(적위)가 곱해진 값이다. 현재 날짜와 관측 위치의 하늘 방향을 얻으려면 고유운동, 시간·좌표계 및 관측자 보정을 별도로 적용해야 한다. 천체별 계 또는 구성원과 측정값이 정확히 일치하는지는 검증하지 않았다.

HIP 55203은 십진 좌표가 비어 있어 같은 항목의 반올림된 시·분·초 및 도·분·초 좌표를 변환했다. `position_precision`이 `rounded_sexagesimal`인 항목으로 식별되며, 정밀도는 원본 각도 표기에 한정된다. 고유운동이 없는 경우 0으로 채우지 않는다.

`position_status`가 `not_available`이면 지도·AR에서 잘못된 위치에 표시하지 말고, 도감에는 위치 정보가 없다고 표시한다. 시차는 품질 검증 전 거리로 단순 역산하지 않는다. V 등급은 관측 여건과 변광 여부를 반영한 육안 관측 가능성 판정이 아니다. 카스토르처럼 다중성은 `component_identity`를 확인 전 상태로 둔다.

## 출처와 배포

- IAU WGSN 이름·식별자: `data/raw/astronomy/iau_wgsn/star_names_table.csv`, https://exopla.net/star-names/modern-iau-star-names/ . 이름 자체의 이용에 관한 IAU 지침: https://exopla.net/wp-content/uploads/2026/01/IAU-WGSN-Guidelines.pdf .
- 위치·밝기: ESA Hipparcos, `data/raw/astronomy/hipparcos_esa_1997/hip_main.dat`, https://vizier.cfa.harvard.edu/vizier/ftp/cats/I/239/ReadMe .
- 한국어 표본과 검색 별칭: `korean_star_names_seed.csv`, `korean_star_aliases.csv`; 원본별 주소는 해당 파일과 `README.md`에 기록했다.
- 보조 한국어 이름: 위키데이터 항목별 URL을 목록에 보존한다. 위키데이터 구조화 데이터의 조건: https://www.wikidata.org/wiki/Wikidata:Licensing .

이 파일은 개발·검토용이다. 한국어 표본 및 Hipparcos의 앱 번들 재배포 조건은 아직 확인되지 않아 공개 배포용이라고 확정하지 않는다. 기계 대조와 출처 조사로 권리자의 별도 허락을 대신할 수 없다.
