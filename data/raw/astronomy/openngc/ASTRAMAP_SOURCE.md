# AstraMap OpenNGC 사용 기록

## 출처

- 프로젝트: [OpenNGC](https://github.com/mattiaverga/OpenNGC)
- 저자 표기: Mattia Verga
- 사용한 스냅샷: `d839b002484f4de9b3c3ead060df2bf12bc1e072` (2026-12-13)
- 라이선스: [Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/)
- 로컬 원문·라이선스: `README.md`, `NGC_guide.txt`, `CC-BY-SA-4.0.txt`

OpenNGC README는 이 카탈로그가 NGC/IC 천체의 위치와 주요 자료를 모은 데이터베이스이며, 여러 천문 자료원의 정보를 병합했다고 설명합니다. 각 레코드의 `Sources` 필드는 원자료 추적에 사용됩니다.

## AstraMap에서 한 작업

- NGC와 addendum CSV에서 위치가 유효한 비항성 심원천체 유형을 골랐습니다.
- 별·중복·비존재 표시, 좌표가 빠졌거나 범위를 벗어난 행은 앱용 심원천체 목록에서 제외했습니다.
- 적경·적위, 유형, 별자리 약칭, V 등급, 크기, 표면 밝기, 형태, Messier/교차 번호, 통용명, 원본 출처 코드를 앱 번들에 넣었습니다.
- 유형 표기를 한국어로 바꾸고, 좌표는 관측 위치·시각을 적용해 화면 위치로 계산합니다. 검색·도감에서는 전체 항목을 제공하고 하늘 화면의 기본 마커는 제한합니다.
- 플레이아데스(M45)는 기존 도감 대표 항목과 중복되지 않도록 한 항목으로 합쳤습니다.

생성 산출물은 `prototypes/figma_make/source/src/catalogData.ts`이며, `python3 scripts/build_figma_catalog_data.py`로 다시 만듭니다. OpenNGC에서 가져온 심원천체 자료의 출처 표시와 변경 사항을 유지하고, 해당 파생 데이터의 재배포에는 CC BY-SA 4.0 조건을 적용합니다. 이 표시는 나머지 앱 코드나 다른 출처의 카탈로그 자료에 대한 라이선스 선언이 아닙니다.
