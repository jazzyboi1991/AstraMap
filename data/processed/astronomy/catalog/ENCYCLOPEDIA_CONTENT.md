# 천체 도감 데이터와 재생성 안내

기준일: 2026-12-07. 이 폴더의 자료는 개발용 데이터 스냅샷이며, 앱 화면 통합과 원본별 재배포 권한 확인은 별도 작업이다.

## 범위와 결과물

- `encyclopedia_content_v1.json`: 태양·달·행성 10개 및 별자리 88개의 한국어 소개, 기본 물리량, 관측 메모를 담는다. 별자리의 일반 소개와 경계·별자리 선 그림은 서로 다른 개념이다.
- `star_encyclopedia_v1.json`: 현행 IAU 고유명 675개 각각에 이름·별자리·표시명·구성원 판정·관측 천체측정·광도 정보를 연결한다. IAU 표에서 위치가 비어 있던 14개는 지정 명칭과 정확히 일치하는 SIMBAD 식별자를 통해 보완했으며 원본, TAP 질의, 업데이트 날짜와 측정 bibcode를 보관한다. 구성원 문자가 명시된 이름 가운데 Hipparcos Double/Multiple 구성요소 해와 고유 대응한 9개는 해당 좌표 해를 `hipparcos_component_solution`에 함께 싣고, 좌표 해 품질과 연결 방법을 남긴다. Qigong은 IAU의 HIP 식별자가 CCDM 계에서 분리 수록된 Hipparcos 항목과 일치함을 기록한다. Siwarha는 2026년 논문의 상대천체측정(2024-12-06)을 `component_relative_astrometry`로 제공한다. 관측 논문은 중력적으로 결합한 동반성인지는 후속 관측 전까지 후보로 다룬다. 구성원 문자가 생략된 이름 가운데 Hipparcos 품질 A/B, 변광 플래그 없음, 구성요소 간 Hp 차이 0.5등급 이상인 30개에는 J1991.25 당시 가장 밝았던 구성요소 위치 후보를 함께 제공한다. 이는 현재 구성원이 가장 밝다는 보증이 아니다. 개별 해가 없는 항목은 계/목록 위치임을 한국어 메모로 명시한다. 시차 신호대잡음비가 5 이상이고 양의 시차인 경우에만 역수로 거리를 계산한다. 성간소광을 보정하지 않은 거리이며, 그 밖의 경우 거리는 비워 둔다. 분광형, 질량, 반지름, 온도 등 직접 출처가 없거나 검증되지 않은 속성을 추정해 넣지 않는다.
- 모바일 번들용 gzip 파일 `star_encyclopedia_v1.json.gz` 및 `star_atlas_v1.json.gz`도 함께 만든다. 원본 JSON은 확인·검토용으로 보존한다.
- `star_atlas_v1.json`: 지도용 9,028개 점을 담는다. Hipparcos 본 목록에서 Johnson V≤6.5이고 위치가 있는 8,870개를 기본으로 하고, 기준보다 어두워도 IAU 이름이 붙은 별을 포함한다. 그 추가분은 HIP 식별자가 있는 이름 항성 84개와 HIP가 없는 항성명 74개다. 한 HIP에 여러 IAU 이름이 연결될 수 있으므로 별 위치는 HIP 점 하나에 이름 배열로 연결한다.
- `encyclopedia_details_v1.json`: 시리우스·베텔게우스·베가 및 오리온자리·거문고자리의 출처 기반 장문 설명을 보존한다. 나머지 672개 항성은 이름표와 측정 속성에서 만든 짧은 사실형 소개를 사용한다.
- 앱 도감은 위 자료에 더해 OpenNGC에서 분류한 심원천체를 포함한다. `scripts/build_figma_catalog_data.py`가 태양계 천체 9개, 고유 항성명 별 675개, 별자리 88개, 심원천체 12,580개를 앱 데이터로 묶는다. 주요 태양계 천체와 잘 알려진 별자리·심원천체는 개별 설명을 제공하고, 나머지도 분류와 측정 자료를 반영해 기본 소개를 만든다.
- 앱의 항성 프로필은 시차 거리, Johnson V 겉보기등급, 절대등급 추정값을 보여 준다. 절대등급은 `Mᵥ = mᵥ − 5 log₁₀(d/10 pc)`로 계산하며 성간 소광을 보정하지 않는다. 자료가 없으면 추정하지 않고 표시를 비워 둔다. 심원천체는 OpenNGC에 거리와 고유 광도가 대부분 없으므로 일부 대표 대상에만 참고 거리값을 보여 주고, 나머지는 미수록으로 표시한다. V 밴드 총등급은 표면 밝기나 맨눈 관측 가능성을 뜻하지 않는다. 별자리는 하늘의 구역이므로 별자리 자체의 거리와 밝기는 없다.
- `../assets/icons/*.svg`: 외부 삽화나 사진을 쓰지 않고 만든 11개 천체 분류 아이콘.
- `../assets/constellations/*.svg`: 별자리 선 자료의 88개 도식. 크레딧과 조건은 `../assets/ASSET_ATTRIBUTION.md`에 기록한다.

## 항성 자료와 기준

IAU WGSN 이름표의 HIP, Bayer ID, 별자리, 분광형 보조 정보를 보존한다. Gaia DR3의 HIP 대표 이웃 대응이 해 유형 31/95, RUWE≤1.4, `duplicated_source=false`를 만족하는 157개 HIP에 대해서는 Gaia DR3 위치·고유운동·시차를 우선하고, 나머지는 Hipparcos J1991.25 위치 자료를 사용한다. HIP가 없는 14개 이름의 보완값은 SIMBAD exact identifier match와 개별 bibcode에서 가져왔다. 13개는 Gaia EDR3 reference epoch J2016.0, PSR B1257+12는 2013 timing astrometry이며 좌표 epoch가 명시되지 않은 source-specific 값으로 표시한다. 나머지 HIP 없는 이름은 IAU 원본 좌표를 유지한다. IAU 구성원 표기와 Hipparcos 구성요소 해가 고유 대응한 9개에는 구성원별 보조 위치 해를 함께 제공하고, Qigong은 분리된 Hipparcos 항목으로 기록한다. Siwarha의 관측 상대 위치와 후보 상태를 수록한다. 별도 구성원 표기가 없는 30개에는 과거 Hipparcos 등급으로 추정한 밝은 구성원 위치 후보가 있다. 이 해가 없는 항목의 기본 위치는 계/목록 위치로 다루며 구성원 좌표라고 단정하지 않는다. Heka 좌표 대응은 IAU CSV에 epoch가 없어 J2000을 가정한 보강 연결이다. 이름별 근거·품질·측정원은 `named_star_component_resolution.csv`를 참조한다.

도감에 표시하는 Johnson V는 Hipparcos 측광을 우선 사용하고, 이용할 수 없으면 IAU 표의 등급을 사용한다. Gaia G/BP/RP는 별도 필드로 유지하며 Johnson V와 혼용하지 않는다. Hipparcos의 합성 측광 플래그도 제공한다. 고유운동은 천체의 위치를 관측 시각에 맞춰 전파할 때 사용한다. 위치 출처, 기준시각, Gaia source_id, 시차 오차를 레코드에 남긴다.

## 범위 선택과 제외 데이터

초기 하늘 지도는 일반 스마트폰에 적합한 수천 개 규모로 시작한다. 지도용 기준 V≤6.5는 어두운 하늘에서의 대표 등급 한계이며, 도심에서 보인다는 보증이 아니다. 도심 관측 여부는 위치·시각·대기·주변 밝기와 기상 자료를 반영하는 별도 계산 대상이다. IAU 고유명 목록은 기준 등급보다 어두운 별도 포함해 명칭 검색과 도감에서 보존한다.

IAU WGSN의 Naked Eye Catalog는 성단·은하 등 흐릿한 천체까지 함께 담은 **예비 추출물**이며, IAU가 누락·오류를 알고 있어 수동 검증이 필요하다고 공지했다. 따라서 이를 하늘 지도 점이나 도감 항목의 원본으로 사용하지 않는다. 앱은 심원천체의 식별·좌표·분류에 OpenNGC를 사용하며, 관측 장비에 따른 확인과 개별 거리·고유 광도는 이 카탈로그만으로 보장하지 않는다. [IAU WGSN 카탈로그 안내](https://exopla.net/iau-wgsn-catalogs/)

태양의 NASA NSSDC 자료에서 질량 `1,988,400 × 10²⁴ kg`, 평균 반지름 695,700 km, 분광형 G2 V, 지구에서 본 V(1,0)=-26.74를 넣었다. 반지름에서 계산한 1,391,400 km는 평균 지름 필드에 기록하고 적도지름과 혼동하지 않는다. 행성의 고정 물리량은 NASA Planetary Fact Sheet 기준이며, 행성·달의 순간 겉보기 밝기와 달 위상은 고정 도감 값이 아닌 날짜·위치별 계산 결과다.

## 원본 한계와 이용 조건

1. `IAU` 항성 표는 계속 갱신되는 이름 목록이다. 스냅샷 시점과 source URL은 `data/raw/astronomy/iau_wgsn/ASTRAMAP_SOURCE.md`를 참조한다.
2. Hipparcos 본 목록의 좌표 기준시각은 J1991.25다. 네 개의 V≤6.5 항목은 Hipparcos 본 목록에서 좌표가 빠져 있다. 이름이 지정된 HIP 55203 Alula Australis에는 IAU 이름표 좌표를 대체 표시 후보로 넣었지만 천체 위치 계산의 Hipparcos 해를 대신하지는 않는다. 나머지 세 HIP 항목은 사용 가능한 위치가 없어 하늘 지도에서 제외했다.
3. 74개 IAU 이름은 HIP 번호가 없다. 60개는 IAU 표 좌표를 보존하고, 좌표가 비어 있던 14개는 SIMBAD에서 정확한 명칭 identifier로 찾았다. Gaia EDR3 출처는 J2016.0 좌표·고유운동을 기록하고 PSR B1257+12는 epoch가 확인되지 않은 별도 timing source로 남긴다. Hipparcos crossmatch 자료원이 없는 비-HIP 별은 `sky_positions.py`의 HIP 계산 경로에서 직접 계산하지 않는다.
4. 88개 별자리 도식은 Stellarium 서양 하늘 문화의 선 연결을 변환한 것으로, IAU 공식 경계나 유일한 표준 그림은 아니다. 출처 표시 및 원천에 적용된 CC BY-SA 4.0과 Free Art License의 ShareAlike 조건은 `../assets/ASSET_ATTRIBUTION.md`를 유지한다.
5. Hipparcos, Gaia, IAU 자료의 앱 번들·가공·재배포 조건은 서로 별도로 확인한다. 체크리스트의 사용 전 확인을 완료하기 전에는 이 개발용 파일을 공개 앱 패키지에 포함한다고 간주하지 않는다.

## 재생성

프로젝트 루트에서 다음을 실행한다.

```sh
python3 scripts/build_named_star_component_resolution.py
python3 scripts/build_gaia_dr3_star_review.py
python3 scripts/build_star_encyclopedia.py
python3 scripts/build_encyclopedia_assets.py
python3 scripts/build_encyclopedia_content.py
```

마지막 스크립트는 저장된 원본을 바탕으로 고정 소개 파일을 다시 생성하며 외부 서버에서 새 데이터를 가져오지는 않는다. 최신 원본으로 갱신할 때는 먼저 해당 제공처의 최신 스냅샷과 필드 정의를 확인하고, 이용 조건도 다시 검토한다.

## 주요 출처

- [IAU WGSN 현행 항성명표](https://exopla.net/star-names/modern-iau-star-names/)
- [IAU WGSN Naked Eye Catalog 안내](https://exopla.net/iau-wgsn-catalogs/)
- [Hipparcos Main Catalogue ReadMe](https://vizier.cfa.harvard.edu/vizier/ftp/cats/i/239/ReadMe)
- [ESA Gaia DR3 문서](https://gea.esac.esa.int/archive/documentation/GDR3/)
- [NASA NSSDC 태양계 팩트시트](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)
- [NASA NSSDC 태양 팩트시트](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html)
- [NASA 별 소개](https://science.nasa.gov/universe/stars/)
- [IAU 별자리 설명](https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx)
