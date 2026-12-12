# 한국어 항성 이름 표본

`korean_star_names_seed.csv`는 한국천문연구원 2026 역서 주요 항성표의 고유명 각주 18개와 IAU WGSN 목록을 HR 번호로 연결한 1차 표본이다. 열: HIP, HR, 한국어명, IAU 영문명, 별자리 약칭, 출처 및 주의사항.

- 한국어명 및 HR: https://astro.kasi.re.kr/file/astro_almanac_pdf/20260325110341610.pdf (주요 항성표, 인쇄쪽 192–194)
- 영문명과 HIP 연결: `data/raw/astronomy/iau_wgsn/star_names_table.csv`, https://exopla.net/star-names/modern-iau-star-names/
- 18개 HR이 IAU 자료에서 각각 한 번 일치하고, 모두 숫자 HIP를 갖는 것을 확인했다. IAU 고유명은 별의 특정 구성원에 붙을 수 있어 쌍성·다중성의 개별 식별과 이용 조건은 추가 확인이 필요하다.
- 한국어 표본은 역서 및 개별 출처 기준이다. 검색 별칭의 출처는 `korean_star_aliases.csv`를 참고한다. 이름 수록은 전국·도심 관측 가능 여부를 뜻하지 않는다.
- 자료 취득과 대조만 수행했으며 앱용 통합 및 재배포 조건은 미확정이다.

추가 대조 결과: `component_audit.md`. 출처를 확인한 검색 별칭: `korean_star_aliases.csv`. 구성원 식별은 계속 미확정이다.

2026-12-05 추가: 한국천문학회 영문 용어검색으로 IAU 자료의 숫자 HIP 595개 행을 대조한 `kas_iau_name_comparison.csv`를 작성했다. 영문 정확 일치는 14행이나 동음이의 3건을 제외하고 11건은 개별 검토 후보이며, 미일치 581건은 한국어명이 없다는 뜻이 아니다. 그중 벨라트릭스별·바너드별·센타우루스자리프록시마별을 1차 목록에 추가했다. 표본은 총 21개이며 추가 별칭, 구성원, 배포 조건 검토가 남았다.

2026-12-06: 한국어 이름 보조 자료 343행을 IAU 목록과 비교해 숫자 HIP가 있는 정확 영문명 일치 후보 321행을 `korean_star_names_candidates.csv`로 보관했다. 표기·구성원·출처 이용 조건의 확인 전까지 검토 후보이며, 확정 표본에 자동 병합하지 않았다. 원본과 라이선스 안내는 `data/raw/astronomy/korean_star_names_librewiki/`에 있다.

2026-12-06 재검토: 321개 중 2개는 바이어 기호 불일치로 사용 보류; 319개는 영문명 일치 기반 후보로 유지한다. `star_identity_comparison.csv`, `unmatched_star_review.csv`, `review_2026-12-06.md` 참고.

2026-12-06 추가: 321건에 대한 위키데이터 조회 결과는 `wikidata_star_name_comparison.csv`, 네 다중성 항성의 Hipparcos 부속표 분석은 `component_audit.md`에 기록했다. 후보를 최종 승인한 것은 아니다.

도감의 태양계 천체 및 별자리 1차 설명·속성은 `encyclopedia_content_v1.json`, 데이터 해석과 범위는 `ENCYCLOPEDIA_CONTENT.md`를 참고한다.

2026-12-07 도감 자료 확장: `star_encyclopedia_v1.json`에 IAU 고유명 항성 675개별 측정 속성과 사실형 소개를 연결했다. `star_atlas_v1.json`은 좌표가 유효한 Hipparcos V≤6.5 별과 어두운 IAU 명명 항성을 합친 9,028개 위치점이다. 사용한 epoch와 source는 각 레코드 안에 보존한다. 모바일 번들용으로 두 JSON의 gzip 파일도 제공한다. 재생성: `scripts/build_star_encyclopedia.py`.

도감 시각 자산은 `../assets/`에 있다. 직접 만든 유형 SVG 아이콘 11개와 Stellarium 서양 하늘 문화 선 데이터를 바탕으로 한 별자리 SVG 88개를 제공한다. 출처와 ShareAlike 조건은 `../assets/ASSET_ATTRIBUTION.md`; 재생성은 `scripts/build_encyclopedia_assets.py`다.
