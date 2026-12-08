#!/usr/bin/env python3
"""Generate compact, source-linked starting content for the astronomy guide."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/astronomy'
OUT = ROOT / 'data/processed/astronomy/catalog/encyclopedia_content_v1.json'
FACT = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'
FACT_NOTES = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/planetfact_notes.html'
IAU = 'https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx'
CHECKED = '2026-12-06'

# Diameter: km at equator in NASA table; mass: 10^24 kg. Orbital period:
# tropical days for planets; sidereal days for Moon, as NASA notes specify.
DATA = [
 ('sun','태양','Sun','star','태양은 태양계 중심에 있는 항성으로, 수소와 헬륨을 주성분으로 합니다.',None,1988400,None,None,'태양을 맨눈이나 일반 광학기기로 직접 보지 마세요. 적절한 태양 관측 장비가 필요합니다.','https://science.nasa.gov/sun/facts/'),
 ('moon','달','Moon','natural_satellite','달은 지구의 자연위성입니다. 지구에서 보는 밝은 부분의 모양은 달의 위상에 따라 달라집니다.',3475,0.073,27.3,'earth','밝은 달은 육안으로 볼 수 있지만 구름, 고도와 시간에 따라 관측 조건이 달라집니다.','https://science.nasa.gov/moon/facts/'),
 ('mercury','수성','Mercury','rocky_planet','수성은 태양에 가장 가까운 행성으로, 충돌구가 많은 암석질 표면을 지닙니다.',4879,0.330,88.0,'sun','태양에서 멀리 떨어져 보이지 않아 관측 가능한 시간이 제한됩니다.','https://science.nasa.gov/mercury/facts/'),
 ('venus','금성','Venus','rocky_planet','금성은 두꺼운 대기에 덮인 암석 행성으로, 태양계에서 표면 온도가 가장 높은 행성입니다.',12104,4.87,224.7,'sun','밝게 보일 수 있지만 관측 가능 여부는 태양과의 위치 및 시각에 따라 달라집니다.','https://science.nasa.gov/venus/venus-facts/'),
 ('earth','지구','Earth','rocky_planet','지구는 우리가 살고 있는 행성으로, 표면에 바다가 있습니다.',12756,5.97,365.2,'sun','지표 관측자의 하늘 지도에는 관측 대상 행성으로 표시하지 않습니다.','https://science.nasa.gov/earth/facts/'),
 ('mars','화성','Mars','rocky_planet','화성은 표면의 산화철 때문에 붉게 보이는 암석 행성입니다.',6792,0.642,687.0,'sun','밝기와 보이는 시간은 지구와 화성의 위치에 따라 달라집니다.','https://science.nasa.gov/mars/facts/'),
 ('jupiter','목성','Jupiter','gas_giant','목성은 태양계에서 가장 큰 행성이며, 주로 수소와 헬륨으로 이루어져 있습니다.',142984,1898,4331,'sun','밝게 보일 수 있으나 실제 관측 여부는 시간과 날씨 등에 따라 달라집니다.','https://science.nasa.gov/jupiter/jupiter-facts/'),
 ('saturn','토성','Saturn','gas_giant','토성은 얼음과 암석 입자로 이루어진 뚜렷한 고리로 잘 알려진 행성입니다.',120536,568,10747,'sun','행성을 볼 수 있어도 고리의 형태를 구분하려면 광학 장비가 필요합니다.','https://science.nasa.gov/saturn/facts/'),
 ('uranus','천왕성','Uranus','ice_giant','천왕성은 자전축이 크게 기울어진 차가운 거대 행성입니다.',51118,86.8,30589,'sun','어두운 곳에서도 육안으로 찾기 어려우며 도심에서는 광학 장비가 유용합니다.','https://science.nasa.gov/uranus/facts/'),
 ('neptune','해왕성','Neptune','ice_giant','해왕성은 태양계의 여덟 번째 행성이며 차가운 얼음 거대행성입니다.',49528,102,59800,'sun','맨눈으로 보기 어려워 관측에는 광학 장비가 필요합니다.','https://science.nasa.gov/neptune/neptune-facts/'),
]

def main():
    bodies = []
    for key, ko, en, kind, description, diameter, mass, period, orbit_center, note, source in DATA:
        bodies.append({
            'id': f'solar_system:{key}', 'name_ko': ko, 'name_en': en,
            'type': kind, 'description_ko': description, 'description_source': source,
            'icon_path': f"../assets/icons/{'sun' if key == 'sun' else 'moon' if key == 'moon' else 'planet'}.svg",
            'observation_note_ko': note,
            'physical_properties': {'equatorial_diameter_km': diameter,
                                    'mass_10e24_kg': mass,
                                    'orbital_period_days': period,
                                    'orbital_period_kind': ('sidereal' if orbit_center == 'earth' else 'tropical') if period is not None else None,
                                    'orbit_center': orbit_center,
                                    'mean_diameter_km': 1391400 if key == 'sun' else None,
                                    'mean_radius_km': 695700 if key == 'sun' else None,
                                    'source': ('https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html' if key == 'sun'
                                               else FACT if diameter is not None else None),
                                    'notes_source': FACT_NOTES if diameter is not None else None},
            'spectral_type': 'G2 V' if key == 'sun' else None,
            'visual_magnitude_v_at_1_au': -26.74 if key == 'sun' else None,
            'additional_properties_source': 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html' if key == 'sun' else None,
            'sky_target_from_earth': key != 'earth',
        })
    with (RAW / 'korean_constellation_names/constellation_names_ko.csv').open(encoding='utf-8', newline='') as f:
        names = list(csv.DictReader(f))
    with (RAW / 'constellation_lines/western_segments.csv').open(encoding='utf-8', newline='') as f:
        segments = list(csv.DictReader(f))
    constellations = []
    for row in names:
        abbr = row['abbreviation']
        constellations.append({
            'id': f'constellation:{abbr}', 'abbreviation': abbr,
            'name_ko': row['korean_name'], 'latin_name': row['latin_name'],
            'icon_path': f'../assets/constellations/{abbr}.svg',
            'description_ko': f"{row['korean_name']}({row['latin_name']})은 국제천문연맹이 정한 하늘의 88개 구역 중 하나입니다.",
            'description_source': IAU,
            'line_segment_count': sum(s['abbreviation'] == abbr for s in segments),
            'line_source': 'data/raw/astronomy/constellation_lines/western_segments.csv',
            'visibility_note_ko': '관측 가능 여부는 위치, 날짜와 시각, 별의 밝기, 날씨와 주변 밝기에 따라 달라집니다.',
        })
    content = {
        'schema_version': 1, 'sources_checked_on': CHECKED,
        'refresh_policy': '정적 설명은 연 1회와 주요 출처 변경 시 재확인; 위치·밝기·관측 전망은 별도 계산',
        'solar_system': bodies,
        'constellations': constellations,
        'star_entry': {
            'catalog_path': 'data/processed/astronomy/catalog/star_encyclopedia_v1.json',
            'sky_atlas_path': 'data/processed/astronomy/catalog/star_atlas_v1.json',
            'generic_description_ko': '항성은 스스로 빛을 내는 천체입니다. 밝기와 하늘에서 보이는 위치는 관측 조건과 시각에 따라 달라집니다.',
            'source': 'https://science.nasa.gov/universe/stars/',
            'icon_path': '../assets/icons/star.svg',
            'detail_catalog_path': 'data/processed/astronomy/catalog/star_encyclopedia_v1.json',
            'individual_descriptions_status': 'data_driven_profiles_generated_for_all_iau_named_stars',
            'position_and_visibility_status': 'requires_runtime_calculation',
        },
    }
    if len(names) != 88 or len({c['id'] for c in constellations}) != 88:
        raise ValueError('Expected exactly 88 unique constellations')
    with OUT.open('w', encoding='utf-8') as f:
        json.dump(content, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'Wrote {len(bodies)} solar-system entries and {len(constellations)} constellations to {OUT}')

if __name__ == '__main__':
    main()
