# 최신 항성 자료 확인: 2026-12-07

## 프로젝트 기준 버전 선택

프로젝트의 항성 위치 자료는 **Gaia DR3**를 기준으로 삼는다. DR4는 2026-12-02 공개된 최신판이지만, 막 공개된 대형 자료와 아카이브 혼잡에 기대지 않도록 이번 작업 범위에서는 적용하지 않는다. DR3는 Gaia EDR3와 같은 천체 위치·고유운동 기준시각 J2016.0 (TCB)을 사용한다. 자세한 기준시각은 [Gaia DR3 자료 설명](https://gaia.aip.de/cms/data/gdr3/)을 참고한다.

대응 자료는 ESA Gaia Archive의 DR3 `hipparcos2_best_neighbour` 및 `hipparcos2_neighbourhood`를 기준으로 한다. best-neighbour는 대표 후보, neighbourhood는 추가 후보까지 포함한다. Gaia 공식 설명상 교차대응은 위치 정보 기반이며 다중성, 중복 및 Gaia에서 분해된 대상이 식별을 어렵게 할 수 있다. 따라서 자동으로 HIP 이름과 Gaia 개별 구성원을 동일시하지 않고, 모든 대응 후보와 `angular_distance`, `xm_flag`, 천체 측정 오차·품질을 보존해 검토한다. [Gaia DR3 교차대응 설명](https://gea.esac.esa.int/archive/documentation/GDR3/Catalogue_consolidation/chap_crossmatch/sec_crossmatch_algorithm/)

2026-12-07 점검에서 ESA TAP 동기 조회는 HTTP 503을, CDS VizieR TAP은 시간 초과를 반환했다. TAP을 반복 호출하지 않고, 공식 ESA 정적 배포의 대표 교차대응 파일 `Hipparcos2BestNeighbour.csv.gz` (1.8 MB)를 한 번 내려받았다. 도감 675개 이름 중 600개에는 HIP가 있고, 384개 HIP가 385개 이름 행에 대응한다. 한 행이 더 있는 이유는 HIP 72105를 공유하는 `Izar`와 `Pulcherrima` 두 이름이다. 216개 HIP와 HIP 식별자가 없는 74개 이름은 대표 대응표에서 연결되지 않았다. 원본·체크섬은 `data/raw/astronomy/gaia_dr3/cross_match/ASTRAMAP_SOURCE.md`에 기록했다.

Gaia Archive의 비동기 질의로 384개 대표 대응 source_id의 DR3 측정값을 받았다. 원본 VOTable은 `data/raw/astronomy/gaia_dr3/query_results/7e41f82a-f1a3-11f1-8bc2-bc97e148b76b-O-result.vot`에 보존하고, 384행 CSV로 변환했다. 조회된 해 유형은 95가 191개, 31이 168개, 위치 전용 3이 25개다. RUWE 값이 있는 359개 중 174개는 1.4 이하, 185개는 1.4 초과다. `duplicated_source=true`는 25개이며, 해 유형 31/95·RUWE≤1.4·중복 아님 기준의 일반적 품질 선별을 통과한 것은 157개다. 전체 수치와 변환 방법은 `data/raw/astronomy/gaia_dr3/GAIA_DR3_MEASUREMENTS.md`에 기록했다.

385개 source 후보를 포함하는 별도 neighbourhood 결과도 확보했다 (`data/raw/astronomy/gaia_dr3/query_results/3d4218a9-f1a6-11f1-8bc2-bc97e148b76b-O-neighbourhood.csv`). 384개 HIP에 대한 385행이며, HIP 76127만 2개 source 후보가 있어 대안의 해 유형·점수·등급을 best-neighbour와 대조했다. 후보 수가 하나라는 사실만으로 물리적 구성원 동일성을 보증하지는 않는다.

현행 IAU 이름표 675개에 Bayer ID의 명시적 구성원(11개), IAU WGSN의 기본 판정 규칙(표기가 없으면 시각적으로 가장 밝은 구성원), 과거 IAU 구성원 근거, 현재 USNO WDS 쌍 행과 Gaia 결과를 결합했다. 이름별 표는 `named_star_component_resolution.csv`, 재생성 요약은 `NAMED_STAR_COMPONENT_RESOLUTION.md`, 스크립트는 `scripts/build_named_star_component_resolution.py`다. WDS의 현재 쌍 행은 역사적 WDS 식별자가 확인된 235개 이름에서 찾았다. WDS 등급은 개별 관측·측정에 따라 다를 수 있어 이름의 정확한 구성원을 단독 확정하는 용도로 쓰지 않는다.

고품질 선별을 통과한 157 HIP는 이제 `src/sky_positions.py`에서 Gaia DR3를 우선 사용하며, 나머지 HIP는 Hipparcos로 대체한다. 계산 결과는 측정 자료원, 기준시각, Gaia source_id, 구성원 미확정 상태 및 누락된 거리·시선속도 가정을 함께 반환한다. Gaia source는 HIP의 대표 후보이고 이름이 지정한 Aa/A 등 세부 구성원과의 일대일 동일성은 여전히 확정되지 않았다. 이에 따라 지도에는 계 또는 광중심 방향의 점 표식으로 쓰고, 구성원별 분리 위치를 표현할 근거로 쓰지 않는다.

Gaia DR3 교차대응 자료를 제공하는 Gaia@AIP는 [Hipparcos2 neighbourhood 페이지](https://gaia.aip.de/metadata/gaiadr3/hipparcos2_neighbourhood/)에서 CC BY-NC 3.0 IGO를 표시한다. 따라서 그 미러의 자료는 앱 번들·상업적 이용 조건을 확인하기 전 배포용으로 사용하지 않는다. 가능하면 ESA 원본을 사용하고, 출처 및 적용 조건을 별도 검토한다.

## IAU 이름

IAU WGSN의 [현행 이름표](https://exopla.net/star-names/modern-iau-star-names/)를 2026-12-07에 다시 확보해 첫 번째 표를 추출했다. 675개 고유명 중 7개가 이전 추출본보다 새로 나타났다. 이전 추출본의 669행에는 두 번째 표의 머리글 1행이 잘못 들어 있었으며, 이를 제거해 `iau:proper names`가 검색 결과에 나타나지 않도록 했다. 이전 CSV와 새로운 HTML 스냅샷은 `data/raw/astronomy/iau_wgsn/`에 보관한다.

이전 IAU 사본의 구성원 글자는 현재 이름표의 구성원 정보와 동일하다고 자동 확정하지 않는다. `iau_historical_component_evidence.csv`는 이전 표와 현재 표를 비교한 근거 자료이며, 2026-12-07에 다운로드한 Gaia 구성원 해를 의미하지 않는다. `iau_coordinate_conflicts.csv`의 11개 좌표 차이도 원본별 기준시각과 구성원 검토가 필요하다.

## Gaia DR4 검토 기록 (현재 적용 대상 아님)

ESA [Gaia DR4 공식 문서](https://gea.esac.esa.int/archive/documentation/GDR4/index.html)에 따르면 DR4는 2026-12-02 공개되었고 기준시각은 J2017.5다. 기존 Hipparcos 좌표의 J1991.25와 다르므로 데이터 출처와 기준시각을 함께 보존하고 각각 맞는 고유운동으로 계산해야 한다.

Gaia DR4가 최신이라는 이유만으로 모든 항성에 대해 무조건 가장 정확하다고 가정하지 않는다. 밝은 별, 중복 관측, 다중성, 결측값, 단일성 가정에 부적합한 천체와 각각의 측정 불확도·품질을 확인해야 한다. ESA는 별도로 [밝은 별 처리](https://gea.esac.esa.int/archive/documentation/GDR4/Introduction/chap_cu0int/cu0int_sec_mission/cu0int_ssec_spacecraft_intro.html)와 [다중성 모델](https://gea.esac.esa.int/archive/documentation/GDR4/Data_processing/chap_cu3ast/sec_cu3ast_intro/ssec_cu3ast_intro_motion.html)을 설명한다.

공식 [Gaia DR4 아카이브 설명](https://borowiecki.dev/pdf/2612.02808#page=14)에 따르면 DR4의 외부 목록 사전 교차대응이 직접 제공되지 않아 DR3의 Hipparcos 교차대응과 `gaiadr4.dr3_neighbourhood`를 연결하는 방법을 사용할 수 있다. 이 연결은 후보이며 DR4의 새 천체 측정으로 직접 교차 식별한 결과가 아니다. 여러 후보, 세부 구성원 및 일치하지 않는 천체를 별도로 검토해야 한다.

2026-12-07에 ESA TAP 동기 조회를 시도했으나 서버는 대기열 포화로 HTTP 503을 반환했다. AIP 대체 TAP 접근은 502를 반환했다. 따라서 **DR4 개별 측정값은 아직 확보·검증하지 않았고 앱 데이터에 적용하지 않았다.** 기존 `sky_positions.py`와 도감 좌표는 계속 Hipparcos에 기반한다. Gaia DR4 조회가 가능해지면 원본 결과와 질의 시점·오류·불확도·대응 후보를 보존한 뒤 별별로 검증한다. 앱의 기존 이름 및 위치를 최신·최정확하다고 표시하지 않는다.

Gaia 데이터와 교차대응 테이블은 제공처별 이용 조건도 확인한다. 예를 들어 [AIP의 Gaia DR3 Hipparcos2 neighbourhood 페이지](https://gaia.aip.de/metadata/gaiadr3/hipparcos2_neighbourhood/)는 CC BY-NC 3.0 IGO를 표시하므로, 상업 이용 가능 여부와 ESA 원본의 조건을 별도로 확인하기 전 앱 번들에 사용하지 않는다.

## DR4 조회 실패 이력

ESA에서 DR4 임의 항목 1건은 조회되었지만, 베가(HIP 91262) 1건의 DR3→DR4 교차 조회는 HTTP 503으로 거절되었다. AIP의 DR4 단일 항목 조회도 HTTP 502로 실패했다. 임의 항목 1건은 베가에 대응하는 측정값이 아니므로 적용하지 않았다. 서버 부담을 줄이기 위해 반복 조회를 중단했다. DR4는 v1 기준 자료에서 제외했으며, 실패 이력만 보존하고 재실행하지 않는다.
