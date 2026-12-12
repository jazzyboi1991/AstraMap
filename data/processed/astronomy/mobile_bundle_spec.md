# 모바일 천문 자료 번들 v1

기준일: 2026-12-12. 플랫폼 독립 JSON/gzip/SVG 번들을 `data/processed/mobile_bundle_v1/`에 생성했다. 현재 프로젝트는 모바일 앱 런타임이 없으므로 이 결과는 앱 내부 데이터 연결용 후보 패키지이며, 특정 iOS/Android API와 통합된 산출물은 아니다.

## 포함 자료

| 경로 | 자료 | 연결 규칙 |
|---|---|---|
| `stars/star_atlas_v1.json.gz` | 지도용 9,028개 별 위치·밝기 레코드 | `id`를 안정 식별자로 사용. 별자리/도감 객체 식별자와 동일하다고 가정하지 않는다. |
| `stars/star_encyclopedia_v1.json.gz` | IAU 고유명 항성 도감 675건 | 검색 인덱스의 `iau:` ID가 이 목록의 `id`와 일치한다. |
| `stars/star_search_index.json` | 완전 일치 검색 인덱스 1,856개 키 | 키는 Unicode NFC, casefold, 공백 제거를 적용. 결과의 모든 ID를 반환한다. |
| `stars/special_star_search.json` | 별칭·비항성 이름 검색 대상 | 검색 인덱스 결과의 `hip:`, `simbad:`, `asterism:` ID를 이 파일에서 해석한다. |
| `encyclopedia/content_v1.json` | 태양계 천체 10건·별자리 88건 설명 | 각 `icon_path`와 `line_source`를 확인한다. 순간 위치·밝기는 별도 계산값이다. |
| `assets/constellation_icons_v1.json` | 별자리 도식의 선분과 별 점 | 좌표·선은 도식이며 공식 경계선은 아니다. 관련 SVG도 함께 포함한다. |
| `assets/icons/*.svg` | 유형 아이콘 11개 | 현재 외부 사진은 없다. |
| `assets/constellations/*.svg` | 별자리 선 도식 88개 | Stellarium 출처표시와 ShareAlike 조건을 확인한다. |
| `licenses/` | 출처, 범위, 권리 검토 문서 | 번들 사용 시 함께 보존한다. |

번들 manifest의 각 항목은 경로, 원본 프로젝트 경로, 바이트 크기, SHA-256, 권리 상태를 가진다. 이름 검색 결과의 각 ID가 어느 데이터 파일에서 해석되는지도 manifest에 적혀 있다.

## 크기와 조회 기준값

2026-12-12 macOS Python 3.9에서 생성한 번들의 payload는 1,146,983 bytes(약 1.09 MiB), 111개 자산이다. 이 합계는 gzip 파일을 더 풀지 않은 **저장된 패키지 크기 합계**이며 manifest 파일 자체는 포함하지 않는다. 주요 카탈로그 압축 파일은 별목록 479,985 bytes, 도감 199,176 bytes다.

검색 인덱스는 1,856개 키, JSON 파일 217,376 bytes다. 정규화한 5개 조회어(`시리우스`, `베텔게우스`, `vega`, `HIP 72105`, `천랑성`)를 20,000회씩 조회한 기준 실행에서 100,000 lookups에 약 9.47ms가 걸렸다. 이는 데스크톱 Python dict 메모리 조회의 단순 기준이며, 모바일 파일 읽기·초기 파싱·실제 앱 검색 속도를 보장하지 않는다. 실제 스마트폰에서 cold-start 메모리와 검색 응답 시간을 측정해야 한다.

## 생성 및 권리 게이트

프로젝트 루트에서 실행:

```sh
python3 scripts/build_mobile_data_bundle.py
```

원본 개발 카탈로그와 자산을 복사하고 manifest 체크섬을 다시 계산한다. 결과 폴더는 생성 산출물이다. 원본을 손으로 수정하지 말고 각 자료의 원천 파일과 `scripts/build_star_search_index.py`, `scripts/build_encyclopedia_assets.py` 등 생성 절차를 갱신한다.

이 번들의 `distribution_status`는 `development_only_not_cleared_for_public_or_commercial_release`다. 공개 배포 승인에 쓰는 `scripts/validate_bundle_manifest.py`는 모든 자산의 권리 승인을 요구하며, 현재 이 번들은 그 검증을 통과한 것으로 취급하지 않는다. 현재 앱의 수익 모델이 확정되지 않았고, ESA Gaia 자료는 CC BY-NC 3.0 IGO 조건이므로 상업 이용 전 ESA의 사전 허가가 필요하다. 출처별 조건은 `licenses/DATA_RIGHTS_AND_DISTRIBUTION.md`를 따른다.
