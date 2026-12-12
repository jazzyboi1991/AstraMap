# 기상청 단기예보 격자 변환

## 결정

- 기상청 동네예보 격자는 Lambert Conformal 투영이며, 지구 반경 6371.00877 km, 표준 위도 30°·60°, 기준점 38°N·126°E, 기준 격자점 `(nx, ny) = (43, 136)`, 간격 5 km를 사용한다. 전체 격자 사각 범위는 `nx=1..149`, `ny=1..253`이다.[1]
- 공식 APIHub에는 위·경도에서 인근 동네예보 격자 번호를 변환하는 `nph-dfs_xy_lonlat` 서비스가 있다. AstraMap에서는 매 위치 요청마다 위·경도를 로컬 변환 함수에 넣어 `nx, ny`를 만들고, 변환용 네트워크 호출이나 API 키를 추가하지 않는다.[2]
- 구현: `src/kma_grid.py`의 `latlon_to_grid(latitude, longitude)`. 결과는 가장 가까운 1-based `(nx, ny)`이며, 지리 범위가 잘못되었거나 격자 사각 범위 밖이면 `ValueError`를 낸다.

## 확인 결과

| 확인 지점 | 위도, 경도 | 계산된 격자 |
|---|---:|---:|
| 청주시청 | `36.6424586, 127.489043`[3] | `(69, 107)` |
| 오창읍 행정복지센터 | `36.7423841, 127.4545023`[4] | `(68, 109)` |
| 투영 기준점 | `38.0, 126.0` | `(43, 136)` |

청주시청 변환 결과 `(69, 107)`은 `cheongju_sample.json`의 격자와 일치한다. 오창읍 위치는 다른 격자로 변환되므로 청주시 전체에 하나의 격자를 고정하지 않는다. 좌표 입력·기준점·범위 검증은 `tests/test_kma_grid.py`에 있다.

## 한계

`cheongju_sample.json`에는 표본을 요청할 때 사용한 원래 위·경도가 기록되어 있지 않다. 청주시청을 대표 검증점으로 삼았을 때 표본 격자와 일치하는 것은 확인했지만, 표본의 원래 요청 위치와 정확히 대조한 것은 아니다. 이 출처 공백은 위의 기준점 대조와 코드의 동적 변환 확인을 무효화하지 않으며, 과거 표본의 출처 메타데이터 한계로 남긴다.

공식 격자 사각형 안에도 비관측 영역이 있으며, 기상청 자료는 이를 `-99.0`으로 표시한다. 이 함수는 격자 번호만 계산하고 셀에 예보 자료가 존재하는지 판정하지 않는다.[1]

## Sources

[1] https://apihub.kma.go.kr/getAttachFile.do?fileName=%2820240305%29%EB%8F%99%EB%84%A4%EC%98%88%EB%B3%B4+%EA%B2%A9%EC%9E%90%EC%98%81%EC%97%AD+%EC%A0%95%EB%B3%B4.pdf — KMA: Short-term forecast grid area
[2] https://apihub.kma.go.kr/apiList.do?apiMov=4.+%EB%8F%99%EB%84%A4%EC%98%88%EB%B3%B4%28%EC%B4%88%EB%8B%A8%EA%B8%B0%EC%8B%A4%ED%99%A9%C2%B7%EC%B4%88%EB%8B%A8%EA%B8%B0%EC%98%88%EB%B3%B4%C2%B7%EB%8B%A8%EA%B8%B0%EC%98%88%EB%B3%B4%29+%EC%A1%B0%ED%9A%8C&seqApi=10&seqApiSub=286 — KMA APIHub: DFS_XY_CONVERT
[3] https://nominatim.openstreetmap.org/search?q=Cheongju%20City%20Hall%2C%20South%20Korea&format=jsonv2 — OpenStreetMap Nominatim: Cheongju City Hall
[4] https://nominatim.openstreetmap.org/search?q=%EC%98%A4%EC%B0%BD%EC%9D%8D%20%ED%96%89%EC%A0%95%EB%B3%B5%EC%A7%80%EC%84%BC%ED%84%B0%20%EC%B2%AD%EC%A3%BC%EC%8B%9C&format=jsonv2 — OpenStreetMap Nominatim: Ochang-eup Office
