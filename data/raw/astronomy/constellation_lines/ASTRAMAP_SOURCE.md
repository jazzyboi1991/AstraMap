# 서양 별자리 선 데이터

- 원천: Stellarium 팀, Western sky culture, Stellarium 0.22.2. 배포본: CRAN skyscapeR 2.0.0, https://cran.r-project.org/package=skyscapeR
- `skyscapeR_2.0.0.tar.gz`: 원본 패키지. `skyscapeR/data/constellations.rda`: 원본 데이터. `skyscapeR/inst/COPYRIGHTS`: 출처 및 라이선스 고지. `skyscapeR/man/constellations.Rd`: 데이터 설명.
- `western_segments.csv`: 원본 R 데이터프레임의 modern 88개 별자리에서 선 끝점의 연속된 HIP 번호 쌍을 행으로 추출한 파생 데이터. 열은 별자리 영어명, 국제 약칭, 해당 별자리 내 선 번호, 시작 HIP, 끝 HIP 순이다. 별자리는 88개, 선은 676개, 고유 HIP 번호는 692개다.
- 기존 ESA 1997 Hipparcos 원본과 HIP 번호를 대조한 결과 692개 모두 번호와 적경·적위가 있다. 이는 번호 및 좌표 존재 여부 확인이며 별의 구성원, 실제 하늘 위치 정확도까지 검증한 것은 아니다.
- 서양 별자리 도형의 한 표현이며 공식 IAU 경계 또는 유일한 별자리 선 형태가 아니다. 한국어 이름은 별도 준비가 필요하다.
- skyscapeR COPYRIGHTS는 원천 서양 하늘 문화의 라이선스를 `CC BY-SA 4.0 International Public License + Free Art License`로 기재하며 선 끝점도 해당 고지의 대상이다. 앱 배포 전에 적용 범위와 표시·공유 조건을 검토하고 원천 고지 전문을 함께 확인한다. https://creativecommons.org/licenses/by-sa/4.0/ 및 https://artlibre.org/licence/lal/en/
- 취득일 2026-12-05. 앱 자산으로 통합하거나 원본 별 데이터의 배포 권한을 확인한 상태는 아니다.
