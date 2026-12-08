# JPL DE440s 태양계 천체력

- `de440s.bsp`: NASA/JPL NAIF 공식 배포본. https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp
- 자료 개요: https://naif.jpl.nasa.gov/naif/data_generic.html
- 확보일: 2026-12-05; 크기 32,726,016바이트; SHA-256 `c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2`.
- DAF/SPK 헤더 및 요약을 읽어 총 14개 구간을 확인했다. 대략 1849년 말부터 2150년 초까지의 자료. 구간 경계는 TDB 초로 -4734072000 ~ 4735368000 (J2000 기준). 앱에서 허용할 날짜 범위는 계산 도구로 별도 검증해야 한다.
- 태양·달·지구·수성·금성 중심과 행성계 질량중심의 위치를 포함한다. 화성 이후의 질량중심을 행성 중심과 정확히 같다고 간주하지 않는다. https://naif.jpl.nasa.gov/naif/kernel_selection.html
- `naif0012.tls`: NAIF 윤초 커널. https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls ; 필요에 따라 갱신 여부를 확인한다.
- 천체력은 방향각과 고도를 바로 제공하지 않는다. 관측 위치, 시간·좌표 변환, 시차 및 필요한 보정을 처리하는 계산기가 별도로 필요하다. 행성 밝기·외형 데이터도 별개다.
- SPICE 자료 및 소프트웨어 공개 안내: https://naif.jpl.nasa.gov/naif/public.html ; 출처 및 사용 조건을 배포 전 확인한다.
- 앱 런타임 호환성, 메모리·용량·배터리, 계산 정확도 및 선택 날짜 범위는 미검증. 이 파일을 앱 번들로 확정하지 않는다.
