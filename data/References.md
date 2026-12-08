# AstraMap 데이터·계산 참고 자료

## 별 이름과 구성원 표기

- IAU Working Group on Star Names, [WGSN Bulletin No. 2](https://www.iau.org/static/science/scientific_bodies/working_groups/280/WGSN_bulletin2.pdf) — 이름에 세부 구성원을 명시하지 않았을 때 시각적으로 가장 밝은 구성원에 이름을 적용하는 정책.
- IAU WGSN, [현행 항성 이름표](https://exopla.net/star-names/modern-iau-star-names/) — 이름, Bayer ID, HIP, 좌표와 시각등급 출처 원본 스냅샷은 `raw/astronomy/iau_wgsn/`에 보관.
- IAU WGSN, [Naked Eye Catalog 안내](https://exopla.net/iau-wgsn-catalogs/) — 6.5등급 이하 후보 객체를 담은 예비 목록. 출처가 추출 오류·누락과 추가 검증 필요를 명시하므로 기본 별 지도 기준자료로 사용하지 않는다.
- USNO/WDS, [Washington Double Star Catalog](https://www.astro.gsu.edu/wds/) — 쌍/다중성 구성 기록. 다운로드 원본과 열 정의는 `raw/astronomy/wds/`에 보관. 등급과 구성 관계는 관측 해석의 불확실성을 동반함.

## 항성 천체측정

- ESA Gaia Archive, [Gaia DR3 문서](https://gea.esac.esa.int/archive/documentation/GDR3/) 및 [교차대응 알고리즘](https://gea.esac.esa.int/archive/documentation/GDR3/Catalogue_consolidation/chap_crossmatch/sec_crossmatch_algorithm/) — Gaia 측정값과 Hipparcos2 대표·이웃 후보 대응 자료. 원본과 질의 결과는 `raw/astronomy/gaia_dr3/` 아래 보관.
- ESA, [Hipparcos and Tycho Catalogues](https://www.cosmos.esa.int/web/hipparcos/catalogues) — 기존 Hipparcos 위치 및 다중성 부속자료. 로컬 ReadMe와 원본은 `raw/astronomy/hipparcos_esa_1997/`에 보관.

## 위치 계산

- Skyfield, [별 좌표 안내](https://rhodesmill.org/skyfield/stars.html), [Star API](https://rhodesmill.org/skyfield/api-stars.html), [행성 자료](https://rhodesmill.org/skyfield/planets), [지평 좌표](https://rhodesmill.org/skyfield/positions.html) — `src/sky_positions.py`의 계산 방식 참고.
- NASA/JPL, [DE440/DE440s](https://ssd.jpl.nasa.gov/planets/eph_export.html) — 태양계 천체력. 사용 파일·해시·범위는 `raw/astronomy/jpl_de440s/ASTRAMAP_SOURCE.md`에 기록.
- NASA NSSDC, [태양계 팩트시트](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) 및 [태양 팩트시트](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html) — 태양계 도감 기본 물리량.

출처 표시는 원본 문서의 출처 확인을 돕는다. 앱 배포 전 각 데이터 제공처의 가공·재배포 조건은 별도로 확인한다.
