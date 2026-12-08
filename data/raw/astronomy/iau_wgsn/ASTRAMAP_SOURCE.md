# IAU 별 이름과 별자리 자료

확보일: 2026-12-05. 조사·가공을 위한 원본 및 추출본이며 앱 배포용으로 승인된 데이터가 아니다.

## 항성명

- 출처: IAU Working Group on Star Names, https://exopla.net/star-names/modern-iau-star-names/
- `star_names_page_20261207.html`: 2026-12-07에 확보한 원본 스냅샷. `star_names_table.csv`: 그 첫 번째 표에서 추출한 고유명 675행. 페이지는 계속 갱신된다. `star_names_page.html`, `star_names_table_20261206.csv`는 이전 스냅샷이다.
- 2026-12-07 원본을 비교해 고유명 7개 추가를 확인했다. 이전 추출본에는 두 번째 표의 머리글이 항목 1개로 잘못 포함돼 있었으므로 새 추출에서는 제외했다. 이전 목록의 669행은 실제 이름 668개와 잘못 포함된 머리글 1개였다. 추출 재생성: `python3 scripts/extract_iau_star_names.py data/raw/astronomy/iau_wgsn/star_names_page_20261207.html data/raw/astronomy/iau_wgsn/star_names_table.csv`.
- 현재 표에서 수치 HIP 번호가 기존 Hipparcos 원본에 존재하는 행은 601개. 이는 번호 일치만 세었으며 쌍성 구성원, 중복 번호, 표기 차이의 천체 식별을 검증한 결과가 아니다. 비어 있거나 비숫자인 HIP는 숫자 일치 집계에서 제외했다.
- 날짜·좌표·등급 등은 출처의 각 열 기준이며 빈값이 있다. 고유명은 영문 및 원어 표기이고 한국어 이름은 별도 검토가 필요하다.
- `naming_stars_ursa_2022_snapshot.html`: 핀란드 천문협회 Ursa가 보관한 이전 IAU 항성명 페이지 사본. https://www.ursa.fi/ursa/jaostot/pikkuplan/tahdenpeitot/2022/tahdet/Naming%20Stars%20_%20IAU.html . 확보일 2026-12-07. 사본의 표 449행은 이전 시점의 IAU 이름·구성원·WDS 번호를 제공하며 현재 IAU의 최신 구성원 정의를 자동으로 보증하지 않는다. 원 출처: https://iauarchive.eso.org/public/themes/naming_stars/ . 이 사본의 개별 배포 조건은 확인하지 못했다.

## 별자리

- 출처: https://www.iau.org/IAU/IAU/Astronomy-FAQs/Constellations.aspx
- `iau_constellations_page.html`: 제공 페이지 원본 스냅샷. `constellations_table.csv`: 페이지 표의 88개 항목을 텍스트로 추출한 것. 이름 칸의 발음은 원본 표의 출력 형태를 보존하므로 정규화가 필요하다.
- 이 표는 별자리 이름과 약칭이며, 별들을 연결하는 선 데이터가 아니다. IAU는 공식 별자리 경계와 달리 선 그림의 모양을 정하지 않는다.

## 육안 천체 후보 목록

- 출처: IAU WGSN, https://exopla.net/wp-content/uploads/2025/05/NEC.csv 및 https://exopla.net/iau-wgsn-catalogs/
- IAU WGSN의 예비 Naked Eye Catalog는 9,297행으로 검토했다. 항성 외 천체가 섞여 있고 제공기관이 오류·누락 가능성을 알리며, 등급만으로 도심 관측 가능성을 판정할 수 없어 v1 입력에서 제외했다. 원본 CSV는 보관하지 않는다; 출처와 제외 사유는 이 기록에 남긴다.

## 이용 조건

원본별 앱 번들·가공 및 배포 조건과 필요한 출처 표기는 아직 확인되지 않았다. 확인 전 외부 배포에 포함하지 않는다. 페이지의 이미지와 설명문에도 별도 권리가 있을 수 있다.

## IAU 표에서 좌표가 비어 있던 항성 14개 보완 조회

- 2026-12-07에 IAU 표에서 HIP와 RA/DEC가 모두 비어 있던 항성 14개의 `Designation`을 SIMBAD TAP의 `ident` 별칭 표와 대조했다. 14개 모두 designation과 일치하는 식별 행을 찾았고, 각 대상의 main identifier, 좌표, 객체 유형, 분광형, 시차·고유운동 및 출처 bibcode를 한 번의 TAP 조회로 받았다.
- 원본 응답: `iau_missing_star_resolutions_simbad_20261207.csv`; 재생성 질의: `queries/missing_name_astrometry_20261207.adql`.
- 서비스: SIMBAD TAP, `https://simbad.idia.ac.za/simbad/sim-tap/`. SIMBAD 공지에 따르면 CDS 주 서버가 저하 상태였고 당시 Harvard 미러 자료는 2026-10-14까지 반영되어 있었다: https://simbad.cds.unistra.fr/ . 자료의 `update_date`와 각 `coo_bibcode`/`pm_bibcode`/`plx_bibcode`를 레코드에 보존한다.
- 13개는 Gaia EDR3 카탈로그 bibcode `2020yCat.1350....0G`의 ICRS J2016.0 astrometry를 반영한다. PSR B1257+12는 2013 MNRAS 논문의 별도 timing astrometry를 사용하므로 epoch를 임의로 지정하지 않는다.
- V-band magnitudes는 SIMBAD 측광표의 출처별 관측값이다. 시간에 따라 변하는 대상이거나 자료가 없는 경우 값이 없을 수 있다. 이를 고정된 최신 등급 또는 도심 관측 가능성으로 해석하지 않는다.
- 이 보완은 이름 지정 대상의 좌표 후보를 찾는 것이며, 구성원별 정밀 해나 앱 배포 권한을 확정하지 않는다. SIMBAD, 인용 논문 및 Gaia 측정 자료의 재배포 조건은 별도로 검토한다.

## Siwarha (α Orionis B) 상대천체측정

- 2026-12-07에 공개 논문 Montargès et al. (2026), A&A 711, L12, DOI `10.1051/0004-6361/202661023`에서 2024-12-06 VLT/SPHERE-ZIMPOL 관측값을 추출했다. 공개 논문은 CC BY 4.0이다.
- 핵심 원문값과 유도된 상대 오프셋은 `siwarha_relative_astrometry_2024.json`에 저장했다. 논문값은 분리 52.32±0.18 mas, 위치각 117.12±0.60°(북쪽 기준 동쪽으로 측정), 검출 신호대잡음비 6.1이다. 상대 RA*cos(Dec), Dec 오프셋은 해당 두 측정에서 계산한 값이며 독립 절대 좌표가 아니다.
- 저자들은 검출을 강한 후보로 제시했지만, 한 번 더 궤도 반대편에서 관측하기 전까지 중력적으로 결합한 동반성 여부와 궤도를 확정할 수 없다고 명시한다. 도감은 후보 상태와 관측 epoch를 유지해야 한다.
