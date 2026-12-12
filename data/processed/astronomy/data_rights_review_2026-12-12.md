# 천문 데이터 권리·배포 검토

검토일: 2026-12-12  
검토 범위: 현재 개발용 도감·별 목록·별자리 SVG·모바일 자료 번들  
결론: **개발용 로컬 번들은 만들 수 있으나, 공개 앱 배포 권한은 미승인 상태다.** 현재 번들은 출처별 고지와 함께 보관하고, 상업 배포 승인을 받은 자료처럼 취급하지 않는다.

## 자료별 상태

| 자산/출처 | 확인된 조건·요청 | 번들 처리 | 배포 전 남은 조건 |
|---|---|---|---|
| Gaia DR3 측정값 | ESA Space Science Archives 자료는 CC BY-NC 3.0 IGO. 올바른 출처표시가 필요하고, 직접·간접 금전 이익을 포함한 상업 이용 전 ESA에 허가/라이선스를 신청해야 한다. Gaia credit은 `Credit: ESA, Gaia DPAC`. | 개발 번들에 출처/권리 경고를 붙여 포함. 상업용 번들 승인 아님. | 유료·광고·금전 이익이 있는 서비스면 ESA 사전 허가 필요. 비상업 배포도 CC BY-NC 요건과 수정·출처 표시를 충족해야 한다. |
| Hipparcos Main Catalogue 및 다중성 부속표 | CDS/VizieR I/239 레코드는 천문 카탈로그를 제공하지만 재배포 라이선스 필드는 비어 있다. NASA HEASARC 미러에는 미국 정부 저작물 라이선스가 표시되나, 설명은 원본 ESA/컨소시엄 제작 자료라고 명시한다. 서로 다른 배포본의 권리를 합쳐 단정하지 않는다. | 개발용 스냅샷으로만 포함. | 출처 배포본에 적용되는 권리를 ESA/CDS에 확인하거나, 재배포 조건이 분명한 대체 자료로 교체한다. 상업용 포함 승인을 가정하지 않는다. |
| IAU WGSN 고유 별 이름 | WGSN 지침은 승인된 별 이름을 과학 지정명과 함께 또는 대신 영구적으로 제한 없이 사용할 수 있다고 명시한다. 이 범위는 이름 그 자체이며, 목록 전체의 편집·설명·제3자 한국어 번역까지 포괄한다고 확대하지 않는다. | 영어 이름과 식별자 사용 가능 근거로 기록. | 지침의 정확한 범위 안에서 이름을 사용하고, 목록 출처를 함께 표시한다. |
| 위키데이터 구조화 레이블 | 위키데이터의 구조화 데이터는 CC0으로 제공된다. 위키데이터 한국어 레이블을 가져온 항목은 항목 URL을 보존한다. | CC0 보조명으로 포함. | 데이터 원출처가 별도로 식별된 경우 해당 원출처 조건도 확인한다. |
| 리브레 위키 한국어 후보 | 문서 사이트는 CC BY-SA 3.0을 안내한다. 변경 표시·저작자/출처 표시·동일조건 의무가 있다. 프로젝트는 후보를 도감 기본 이름에 자동 사용하지 않지만 검색/검토 파일에는 보관한다. | 개발 번들에 후보 테이블은 포함하지 않음. 기본 자료의 조합 경로도 라이선스 검토 필요. | 공개 사용 시 출처·변경사항과 적용 가능한 ShareAlike 조건을 유지하거나 해당 후보를 제거한다. |
| 한국천문연구원 역서·한국천문학회 용어검색 | 개별 명칭을 대조했으나, 역서 표와 일괄 용어 결과의 데이터 번들 재배포 허가를 확인하지 못했다. 연구원 사이트의 일반 저작권 안내만으로 개별 발행물의 허가를 추정하지 않는다. | 한국어 명칭 포함 산출물은 개발용에 한정. | 해당 표·자료의 재사용 조건을 확인하거나 이름 사용 범위에 대한 권리자 안내를 받는다. |
| Stellarium 서양 별자리 선 및 88개 SVG | 프로젝트 보관본의 `COPYRIGHTS`는 CC BY-SA 4.0 International 및 Free Art License를 기재한다. SVG는 이 선 데이터와 Hipparcos 좌표를 바탕으로 한 각색이다. | attribution 문서와 원천 고지를 함께 포함. 공개 배포 시 개별 파생물의 정확한 조건 검토 필요. | Credit, 원출처 링크, 변경 표시 및 적용되는 ShareAlike 조건 유지. 원천의 이중 라이선스 적용 범위를 확인한다. |
| 직접 제작 단순 SVG 유형 아이콘 | 프로젝트 생성 스크립트로 만든 단순 기하 도형이다. 프로젝트 전체에 별도 라이선스가 아직 지정되지 않았다. | 개발 번들에 포함. | 공개 재사용 라이선스를 정하거나 앱의 내부 자산으로만 유지한다. |
| JPL DE440s·NAIF 윤초 커널 | NAIF는 NASA/JPL 생성 SPICE 자료를 전 세계 공중에게 무료 제공한다고 안내하고 사용·크레딧 규칙을 제공한다. 현재 앱 번들에 커널 파일 자체는 복사하지 않는다. | 커널 원본은 앱 데이터 번들에서 제외; 기존 로컬 계산 자료로만 유지. | 추후 앱에 포함하려면 커널별 provenance/주석, 크기, NAIF 사용 규칙과 credit 확인. |
| 기상청 API | 공공데이터포털 해당 서비스는 공공저작물 출처표시 제1유형 안내 및 제3자 권리 고지를 제공한다. API 키는 앱 번들에 넣지 않는다. | 실시간 서비스 자료이므로 정적 번들에 넣지 않음. | 서버/클라이언트 호출 구조, 출처표시 위치, 제3자 권리 여부를 API 구현 때 확인한다. |

## 번들 상태와 적용 규칙

`data/processed/mobile_bundle_v1/`은 JSON·gzip·SVG 경로, 크기 및 체크섬을 고정한 **로컬 개발용 패키지**다. `bundle_manifest.json`의 모든 원소는 `rights_status=review_required`이며 `distribution_status=development_only_not_cleared_for_public_or_commercial_release`다. 해당 번들은 배포 허가 검증기에서 승인되어서는 안 된다.

특히 ESA 자료를 포함한 유료·광고 기반 앱이나 간접 수익 서비스는 ESA의 사전 허가 전까지 배포 대상에서 제외한다. 앱의 사업/수익 모델이 정해지지 않았으므로 CC BY-NC 자료에 관한 최종 배포 조건은 아직 결정할 수 없다. 이는 이 문서 작성자가 허락을 대신할 수 없는 권리자의 승인 사항이다.

## 주요 1차 출처

- ESA Space Science Archives 이용 조건 및 데이터 credit: <https://www.cosmos.esa.int/web/esdc/terms-and-conditions>
- Gaia 데이터 라이선스 안내: <https://www.cosmos.esa.int/web/gaia-users/license>
- Gaia DR3 credit/citation: <https://gea.esac.esa.int/archive/documentation/GDR3/Miscellaneous/sec_credit_and_citation_instructions/>
- CDS/VizieR Hipparcos I/239 레코드: <https://cdsarc.cds.unistra.fr/viz-bin/cat/I/239>
- NASA HEASARC Hipparcos 미러의 메타데이터/라이선스: <https://catalog.data.gov/dataset/hipparcos-main-catalog>
- IAU WGSN 이름 사용 지침: <https://exopla.net/wp-content/uploads/2026/01/IAU-WGSN-Guidelines.pdf>
- Wikidata 구조화 데이터 라이선스(CC0): <https://www.wikidata.org/wiki/Wikidata:Licensing>
- 리브레 위키 이용 조건: <https://librewiki.net/wiki/리브레_위키>
- Stellarium 원본 및 파생 도식 조건: <../../raw/astronomy/constellation_lines/ASTRAMAP_SOURCE.md>, <assets/ASSET_ATTRIBUTION.md>
- KASI 정책 및 출처별 검토: <https://www.kasi.re.kr/kor/pageView/134>, `catalog/review_2026-12-06.md`
- NAIF SPICE 자료와 사용 규칙: <https://naif.jpl.nasa.gov/naif/public.html>, <https://naif.jpl.nasa.gov/naif/rules.html>
- 기상청 단기예보 API 안내: <https://www.data.go.kr/data/15084084/openapi.do>

이 문서는 기술적 조건 검토 기록이며 법률 의견서, ESA의 허가, 또는 다른 권리자의 이용허락이 아니다.
