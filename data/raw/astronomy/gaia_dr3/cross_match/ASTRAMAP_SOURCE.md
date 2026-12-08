# Gaia DR3 Hipparcos2 교차대응 원본

- 자료: `Hipparcos2BestNeighbour.csv.gz` (Gaia DR3 공개 배포 파일)
- 출처: [ESA Gaia Archive CDN](https://cdn.gea.esac.esa.int/Gaia/gedr3/cross_match/hipparcos2_best_neighbour/)
- 원본 객체 주소: `https://cdn.gea.esac.esa.int/Gaia/gedr3/cross_match/hipparcos2_best_neighbour/Hipparcos2BestNeighbour.csv.gz`
- 확보일: 2026-12-07
- 압축 파일 크기: 1,816,420 bytes
- MD5: `c6a807c7d1b918e30deedc74b008fb73`
- SHA-256: `23a74b073ad78c6294d8248fc04be95be2cf7ac646162493eb7322c698eb3a9c`
- Gaia DR3의 교차대응 방식과 한계: [ESA 공식 문서](https://gea.esac.esa.int/archive/documentation/GDR3/Catalogue_consolidation/chap_crossmatch/sec_crossmatch_algorithm/)
- 앱 배포 조건: 확인 필요. 이 파일은 HIP 번호와 Gaia `source_id` 후보를 잇는 대응표이며 항성 측정값 자체가 아니다. 미러의 CC BY-NC 조건을 ESA 원본에 그대로 적용하지 말고, ESA 이용 조건과 출처 표기를 따로 확인한다.

프로젝트의 제한된 별 이름 목록과 잇는 파생 파일은 `data/processed/astronomy/catalog/gaia_dr3_hipparcos2_best_neighbour.csv`이다. 재생성: `python3 scripts/extract_gaia_dr3_hipparcos_matches.py`. 여러 결과는 모두 보존한다. `xm_flag`, 이웃 수 및 각도 차이는 검토 단서이지 식별을 자동 확정하는 근거가 아니다.
