# Gaia DR3 측정값을 브라우저에서 받기

ESA TAP 동기 API가 HTTP 503을 줄 때 사용할 브라우저 절차다. **첫 화면에는 ADQL 입력창이 바로 보이지 않는다.** 먼저 상단의 `SEARCH`로 이동해야 한다. 그 화면에서 다시 `Basic`, `Advanced (ADQL)`, `Query Results` 하위 탭이 보인다. `Advanced (ADQL)` 질의는 서버 작업(job)으로 실행되며, 완료된 작업을 CSV로 내려받는다. 공식 안내: [Gaia Archive 데이터 추출 안내](https://www.cosmos.esa.int/web/gaia-users/archive/extract-data).

## 한 번만 실행

1. [Gaia ESA Archive](https://gea.esac.esa.int/archive/)를 연다.
2. 사이트 맨 위의 주 메뉴에서 `SEARCH`를 클릭한다. `HOME`, `SEARCH`, `SINGLE OBJECT`, `VISUALISATION`, `HELP`가 있는 줄이다.
3. 검색 화면 안쪽의 탭에서 `Advanced (ADQL)`을 고른다. 이 탭은 첫 화면에 바로 표시되지 않는다.
4. `queries/named_star_astrometry.adql`의 전체 내용을 ADQL 편집창에 붙여넣고 `Submit Query`를 한 번 누른다.
5. 화면 아래쪽 작업 목록에서 방금 만든 질의의 상태를 확인한다. 완료 상태가 될 때까지 기다리고, 이미 실행 중이면 다시 제출하지 않는다.
6. 완료된 작업 행의 동작 아이콘 중 **세 번째(결과 다운로드)**를 누른다. 필요하면 `Download format`을 `CSV`로 설정한 뒤 다운로드한다.
7. 파일을 `data/raw/astronomy/gaia_dr3/source_measurements.csv`로 저장한다.

질의는 IAU 이름 항성의 Hipparcos2 대표 후보에서 나온 **서로 다른 Gaia DR3 source_id 384개**만 대상으로 한다. 결과 예상 행 수는 최대 384개다. 좌표·고유운동·시차와 오차, 밝기, 천체측정 해 유형, 중복 플래그 및 RUWE를 요청한다. 전체 Gaia 카탈로그를 검색하지 않는다.

## 적용 전 확인

- 내려받은 CSV의 `source_id`가 중복 없이 384개인지, 또는 어떤 ID가 빠졌는지 확인한다.
- `astrometric_params_solved`, `ruwe`, 오차와 결측치를 검토한다. 낮은 해 유형이거나 품질이 좋지 않은 값은 위치 계산에 무조건 쓰지 않는다.
- 이 결과는 HIP 대표 교차대응 후보에 한정되며 `neighbourhood`의 추가 후보나 HIP가 없는 IAU 이름의 위치를 제공하지 않는다.
- 확인 전에는 기존 Hipparcos 좌표를 교체하지 않는다.

CSV 저장 후 이 프로젝트 폴더에 두고 검토를 이어간다. 질의가 실패하면 반복 제출하지 말고 오류 문구나 화면을 보존한다.
