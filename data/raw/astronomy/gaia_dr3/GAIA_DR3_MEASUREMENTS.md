# Gaia DR3 이름 항성 측정값 질의 결과

- 확보일: 2026-12-07
- 질의: `queries/named_star_astrometry.adql`; ESA Gaia Archive의 비동기 ADQL 작업
- Gaia source: `gaiadr3.gaia_source`
- Archive job ID: `7e41f82a-f1a3-11f1-8bc2-bc97e148b76b-O`
- 원본: `query_results/7e41f82a-f1a3-11f1-8bc2-bc97e148b76b-O-result.vot`
- 원본 결과 상태: `QUERY_STATUS=OK`; 질의의 384개 source_id 전부와 반환된 384개 행이 일치한다.
- 정규화 결과: `source_measurements.csv`; `scripts/import_gaia_dr3_votable.py`로 변환한다.
- 이름별 검토 결과: `data/processed/astronomy/catalog/gaia_dr3_named_star_review.csv`; `scripts/build_gaia_dr3_star_review.py`로 대응표와 측정값을 결합한다.
- 보조 이웃 후보 결과: `query_results/3d4218a9-f1a6-11f1-8bc2-bc97e148b76b-O-neighbourhood.csv`; Gaia source 후보 385행/384 HIP를 반환했다. HIP 76127만 두 source 후보가 있어 best-neighbour와 비교했다.
- 이름·구성원 판정표: `data/processed/astronomy/catalog/named_star_component_resolution.csv`; `scripts/build_named_star_component_resolution.py`로 IAU 이름 675개, 현행 구성원 의도, 과거 IAU/WDS 근거와 권장 위치 자료원을 결합한다.
- 단위: `ra`, `dec`는 deg; 좌표 오차와 시차는 mas; 고유운동은 mas/yr; 시선속도는 km/s; Gaia 밝기는 mag; RUWE는 무차원이다. 원본 VOTable에 단위 메타데이터를 보존한다.

## 품질 현황

- 6-parameter 해 (`astrometric_params_solved=95`): 191개
- 5-parameter 해 (`astrometric_params_solved=31`): 168개
- 2-parameter 위치 전용 해 (`astrometric_params_solved=3`): 25개; proper motion과 RUWE가 없어 시각 전파용으로 직접 쓸 수 없다.
- RUWE 존재: 359개; RUWE ≤ 1.4: 174개; RUWE > 1.4: 185개
- `duplicated_source=true`: 25개
- 31/95 해, RUWE ≤ 1.4, `duplicated_source=false`를 함께 요구하는 일반적 품질 선별 통과 후보: 157개

RUWE 1.4는 확정적인 정답/오답 경계가 아니다. Gaia 문서는 RUWE가 1.4보다 상당히 크면 비단성 또는 다른 천체측정 문제를 시사할 수 있다고 설명한다. 별마다 RUWE, 오차, 교차대응 플래그, 밝기, 다중성 기록을 함께 살펴야 한다. [Gaia DR3 공식 품질 설명](https://gea.esac.esa.int/archive/documentation/GDR3/Data_analysis/chap_cu4nss/sec_cu4nss_intro/ssec_cu4nss_intro_inputfiltering.html)

이 자료는 HIP와 Gaia source 간 대표 대응 후보이며 IAU 이름이 의도한 개별 구성원과 같은 천체인지 확인을 끝낸 것은 아니다. 품질 선별 통과 157 HIP의 Gaia 측정은 `src/sky_positions.py`에서 사용하고, 그 밖에는 Hipparcos로 대체한다. 이 사용은 위치 추정을 위한 계/광중심 대표값으로 제한하며, 결과에 source와 구성원 미확정 상태를 함께 반환한다. 이름 의도 및 WDS 정보는 `named_star_component_resolution.csv`에서 대조한다.

사용·재배포 조건 확인은 별도 진행 중이다. 이 파일을 앱 배포에 포함하기 전에 ESA의 Gaia 데이터 인용·이용 조건을 확인한다.
