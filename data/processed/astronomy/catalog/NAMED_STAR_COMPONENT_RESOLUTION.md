# IAU 이름 구성원·Gaia 대응 검토

현행 IAU WGSN 이름표 675개를 기준으로 IAU 표기, 과거 구성원 근거, 현재 USNO WDS 요약표, Gaia DR3 품질 검토 결과를 이름 단위로 결합한 재생성 자료다. 세부 행은 `named_star_component_resolution.csv`에 있다.

## 판정 결과

- 대상: 675개 이름, HIP 식별자 보유 601개
- 현행 IAU Bayer ID에 구성원 글자가 명시된 이름: 11개
- 명시가 없어 IAU WGSN 기본 규칙(시각적으로 가장 밝은 구성원)을 적용한 이름: 664개
- 과거 WDS 식별자로 현재 WDS 자료에서 쌍 행을 찾은 이름: 235개
- 위치 계산용 Gaia DR3 품질 선별 통과 이름 행: 157개
- Hipparcos 대체 권고: 444개
- HIP 없는 수동/비-HIP 연결 대상: 74개

- 현행 IAU 구성원 문자가 Hipparcos 개별 구성요소 해와 고유하게 대응: 9개
- IAU 구성원 HIP와 분리된 Hipparcos 목록 항목이 고유하게 대응: 1개
- 최신 문헌에서 상대 위치가 수록된 명시 구성원: 1개
- Hipparcos 품질 A/B 구성원 해: 8개
- WGSN의 밝은 구성원 규칙을 Hipparcos Hp 등급으로 보강한 위치 후보: 30개
- 좌표 근접성으로 구성원 표기를 보강한 해: 1개
- Hipparcos 절대 구성요소 위치 대신 상대 위치만 있는 명시 구성원: 1개
- 밝기 차·해 품질·변광 표기 기준으로 세부 위치 후보를 부여하지 않은 기본 규칙 이름: 634개
- 명시 구성원은 있으나 해당 측정 해를 찾지 못한 이름: 0개

## 사용 기준과 한계

현행 IAU 표의 Bayer ID에 구성원 글자가 있으면 이를 의도한 대상으로 보존한다. 글자가 없으면 IAU WGSN Bulletin No. 2의 규칙에 따라 시각적으로 가장 밝은 구성원을 기본 대상으로 기록한다. 과거 표의 구성원 표기와 현재 표기는 별도 근거로 남긴다. WDS 쌍 행과 등급은 다중계의 존재 및 구성 파악에 쓰며, WDS 등급은 관측치에 따라 달라질 수 있어 단독으로 현재 IAU 이름 구성원을 확정하는 데 사용하지 않는다.

Hipparcos Double/Multiple COMP 자료(`h_dm_com.dat`)에서 현행 IAU Bayer ID의 명시 구성원 글자를 HIP 번호와 대조하고, HIP가 없는 Heka는 Hipparcos 좌표를 J2000으로 전파해 IAU 표 좌표와 비교한 1 arcsec 이내의 유일 대응으로 확인했다. IAU CSV의 좌표 epoch가 공개되지 않아 J2000은 가정이며, 0.013 arcsec 차이는 확정된 교차식별자가 아니라 보강 근거로 취급한다. Qigong은 IAU HIP 식별자가 CCDM 계 안의 분리된 Hipparcos 항목과 일치함을 확인했다. 구성원별 좌표 해 또는 독립 항목이 식별된 경우 그 자료를 별도 필드에 보존한다. 구성원 글자가 없는 항목은 품질 A/B, 비어 있는 Hipparcos 변광 플래그, 구성요소 간 Hp 차이 0.5 mag 이상을 모두 만족한 30개만 가장 밝은 구성요소 후보 좌표를 제공한다. 이는 J1991.25 관측 광도에 근거한 후보이며 현재 밝기를 보장하지 않는다. 품질 A는 양호, B는 보통, C는 낮음, D는 불확실이므로 A/B만 안정 후보로 세며, 원래 Gaia/Hipparcos 주 좌표를 임의로 덮어쓰지 않는다. 암시적 구성원(시각적으로 가장 밝은 별)이나 HIP 연결이 모호한 경우에는 세부 구성원 좌표를 제공하지 않고 계/목록 위치를 사용한다. Siwarha는 2026년 논문이 보고한 Betelgeuse A 기준 상대 위치를 별도 필드로 제공하며, 중력적으로 결합한 동반성인지는 후속 관측 전까지 미확정이다. 이 범위 제한은 이름별 상태로 기록한다.

Gaia DR3는 공식 Hipparcos2 best-neighbour 교차대응에서 얻은 후보 중 해 유형 31/95, RUWE ≤ 1.4, `duplicated_source=false`인 157개 HIP에 권고한다. 이는 천체의 현재 방향 계산에 쓸 측정 후보이지 IAU가 의도한 하위 구성원과 Gaia source_id 사이의 확정 대응이 아니다. 나머지 별은 Hipparcos로 대체하고, 앱 결과에는 측정원과 구성원 불확실성을 표시한다. Gaia 기준시각은 J2016.0 (TCB), Hipparcos 기준시각은 J1991.25다.

역사적 구성원 근거 분포: `coordinate_disagreement_review` 7, `historical_corroborated_alternative_identifier` 6, `historical_explicit` 158, `identifier_mismatch_review` 7, `not_in_historical_snapshot` 355, `not_specified` 142.

## 출처

- IAU WGSN 현행 항성 이름표: `data/raw/astronomy/iau_wgsn/star_names_table.csv`
- IAU WGSN Bulletin No. 2: https://www.iau.org/static/science/scientific_bodies/working_groups/280/WGSN_bulletin2.pdf
- USNO WDS 현재 요약 및 열 정의: `data/raw/astronomy/wds/wdsweb_summ2.txt`, `wdsweb_format.txt`
- Gaia DR3 측정 및 HIP 대응 검토: `gaia_dr3_named_star_review.csv`
- Hipparcos Double/Multiple 구성요소 해 및 품질 정의: `data/raw/astronomy/hipparcos_esa_1997/h_dm_com.dat.gz`, `ReadMe`
- Siwarha 상대천체측정 원문값·문헌 정보: `data/raw/astronomy/iau_wgsn/siwarha_relative_astrometry_2024.json`
- 과거 IAU 구성원 대조: `iau_historical_component_evidence.csv`
