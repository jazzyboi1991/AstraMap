# AstraMap

한국에서 사용할 천문 관측 모바일 앱입니다. 관측 위치와 시각을 기준으로 하늘 지도·천구·카메라 AR에 천체 방향을 표시하고, 천체 도감에서 대상을 검색해 상세 정보를 확인할 수 있습니다.

## 현재 구현

- Expo/React Native 앱이 Figma Make 기반 화면을 WebView로 표시합니다. 화면 원본은 `prototypes/figma_make/source/`에 있습니다.
- 태양계 관측 대상 9개, IAU 고유명 항성 675개, 별자리 88개와 별자리 연결선 676개를 도감·검색에 연결했습니다.
- OpenNGC 기반 심원천체 12,580개를 도감·검색에 연결했습니다. 하늘 화면은 복잡도를 줄이기 위해 밝은 주요 천체 위주로 기본 마커를 표시하며, 선택한 대상은 하늘 지도·천구·카메라 AR에 추가 표시합니다.
- 별 9,028개의 실제 좌표 자료로 하늘 배경점을 그리고, 도심·교외·어두운 환경 설정에 따라 밝기 한계와 표시 개수를 제한합니다.
- 위치·날짜·시각에 따라 천체의 방위와 고도를 계산합니다. 별자리 선택 시 실제 별 좌표로 그 별자리 선을 표시합니다.

## 실행

자세한 설치·실행 방법과 기기 조건은 [`apps/mobile/README.md`](apps/mobile/README.md)를 참고하세요. 카메라와 방향 센서는 실제 휴대폰에서 확인해야 합니다.

카탈로그 데이터는 `scripts/build_figma_catalog_data.py`에서 생성합니다. WebView 앱 번들을 갱신하려면 `apps/mobile`에서 `npm run sync-figma`를 실행합니다.

## 데이터 출처와 조건

- 별자리 선: `data/raw/astronomy/constellation_lines/`
- 항성·천체 도감 및 권리 검토: `data/processed/astronomy/catalog/`
- 심원천체: [OpenNGC](https://github.com/mattiaverga/OpenNGC), CC BY-SA 4.0. 스냅샷 및 AstraMap 변환 내역은 [`data/raw/astronomy/openngc/ASTRAMAP_SOURCE.md`](data/raw/astronomy/openngc/ASTRAMAP_SOURCE.md)에 기록합니다.
- 데이터 수집·통합·검증 현황: [`data/Required_Data.md`](data/Required_Data.md)

천체 표식은 방향 안내용 참고 정보입니다. 카메라 AR은 건물 차폐나 구름을 판정하지 않으며, 센서 보정과 실제 기기의 관측 정확도는 별도 검증 대상입니다.
