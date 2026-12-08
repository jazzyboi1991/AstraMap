#!/usr/bin/env python3
"""Build a provisional IAU-name catalog; retain source and identity boundaries."""
import csv
import json
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAT = ROOT / 'data/processed/astronomy/catalog'
RAW = ROOT / 'data/raw/astronomy'
GREEK_NAMES = dict(zip('αβγδεζηθικλμνξοπρστυφχψω',
    '알파 베타 감마 델타 엡실론 제타 에타 세타 이오타 카파 람다 뮤 뉴 크시 오미크론 파이 로 시그마 타우 입실론 파이 카이 프시 오메가'.split()))
GREEK_NAMES.update({'ϵ': '엡실론', 'φ': '화이', 'ϕ': '화이', 'µ': '뮤'})

def bayer_korean(value, constellations):
    match = re.fullmatch(r'([αβγδεζηθικλμνξοπρστυφχψωϵϕµ])(\d*)\s+([A-Za-z]{3})', value.strip())
    if not match or match[3] not in constellations:
        return None
    return f"{constellations[match[3]]} {GREEK_NAMES[match[1]]}{match[2]}"

def normalized_label(value):
    return ''.join(unicodedata.normalize('NFC', value).split()).replace('크사이', '크시').replace('엡실런', '엡실론').replace('아이오타', '이오타').replace('로우', '로').replace('프사이', '프시').replace('화이', '파이')

def display_label(korean, iau_name, bayer):
    if not korean and bayer:
        return f'{bayer} ({iau_name})'
    primary = korean or iau_name
    if bayer and normalized_label(primary) != normalized_label(bayer):
        return f'{primary} ({bayer})'
    if korean and bayer and normalized_label(primary) == normalized_label(bayer):
        return f'{primary} ({iau_name})'
    return primary

def rows(path):
    with path.open(encoding='utf-8', newline='') as handle:
        return list(csv.DictReader(handle))

def number(text):
    return float(text.strip()) if text.strip() else None

def sexagesimal(text, hours=False):
    parts = text.split()
    if len(parts) != 3:
        return None
    sign = -1 if parts[0].startswith('-') else 1
    value = abs(float(parts[0])) + float(parts[1]) / 60 + float(parts[2]) / 3600
    return sign * value * (15 if hours else 1)

def main():
    iau = rows(RAW / 'iau_wgsn/star_names_table.csv')
    constellations = {r['abbreviation']: r['korean_name'] for r in rows(RAW / 'korean_constellation_names/constellation_names_ko.csv')}
    seeds = {(x['hip'], x['iau_name'].casefold()): x for x in rows(CAT / 'korean_star_names_seed.csv')}
    candidates = {(x['hip'], x['iau_name'].casefold()): x
                  for x in rows(CAT / 'korean_star_names_candidates.csv')
                  if x['hip'].isdigit() and x['iau_name']}
    labels = {}
    for x in rows(CAT / 'wikidata_star_name_comparison.csv'):
        if x['bayer_id_check'] == 'match' and x['wikidata_korean_label']:
            labels[(x['hip'], x['iau_name'].casefold())] = x
    bayer_labels = {(x['hip'], x['iau_name'].casefold()): x
                    for x in rows(CAT / 'wikidata_bayer_evidence_20261207.csv')
                    if x['lookup_status'] == 'unique_bayer_label'}
    other_labels = {(x['hip'], x['iau_name'].casefold()): x
                    for x in rows(CAT / 'wikidata_other_ids_evidence_20261207.csv')
                    if x['status'] == 'unique_label'}
    aliases = defaultdict(list)
    for x in rows(CAT / 'korean_star_aliases.csv'):
        item = {'text': x['alias'], 'source': x['source_url']}
        if item not in aliases[x['hip']]:
            aliases[x['hip']].append(item)

    required_hips = {x['HIP'].strip() for x in iau if x['HIP'].strip().isdigit()}
    hips = {}
    with (RAW / 'hipparcos_esa_1997/hip_main.dat').open(encoding='ascii') as handle:
        for line in handle:
            hip = line[8:14].strip()
            if hip in required_hips:
                ra, dec = number(line[51:63]), number(line[64:76])
                position_precision = 'decimal_degrees'
                if ra is None or dec is None:
                    ra, dec = sexagesimal(line[17:28], hours=True), sexagesimal(line[29:40])
                    position_precision = 'rounded_sexagesimal'
                hips[hip] = {
                    'ra_deg': ra, 'dec_deg': dec, 'position_precision': position_precision,
                    'v_mag': number(line[41:46]), 'parallax_mas': number(line[79:86]),
                    'pm_ra_cosdec_mas_per_year': number(line[87:95]),
                    'pm_dec_mas_per_year': number(line[96:104]),
                    'combined_photometry': line[272:273] == '*',
                }
    if required_hips - hips.keys():
        raise ValueError(f'Missing HIP rows: {sorted(required_hips - hips.keys())}')
    result = []
    for source in iau:
        name = source['proper names'].strip()
        hip = source['HIP'].strip()
        hip = hip if hip.isdigit() else None
        key = (hip, name.casefold())
        seed = seeds.get(key)
        wd = labels.get(key)
        bayer_wd = bayer_labels.get(key)
        other_wd = other_labels.get(key)
        candidate = candidates.get(key)
        if seed:
            korean = seed['korean_name']
            korean_status = 'kasi_or_kas_seed'
            korean_source = seed['source_korean']
        elif wd:
            korean = wd['wikidata_korean_label']
            korean_status = 'wikidata_secondary_bayer_match'
            korean_source = wd['wikidata_item']
        elif bayer_wd:
            korean = bayer_wd['wikidata_korean_label']
            korean_status = 'wikidata_secondary_bayer_match'
            korean_source = bayer_wd['wikidata_item']
        elif other_wd:
            korean = other_wd['korean_label']
            korean_status = 'wikidata_secondary_identifier_match'
            korean_source = other_wd['wikidata_item']
        else:
            korean = None
            korean_status = 'unavailable'
            korean_source = None
        astrometry = hips.get(hip) if hip else None
        bayer_name = bayer_korean(source['Bayer ID'], constellations)
        result.append({
            'id': 'iau:' + name, 'iau_name': name, 'hip': int(hip) if hip else None,
            'designation': source['Designation'].strip() or None,
            'bayer_id': source['Bayer ID'].strip() or None,
            'constellation': source['Constellation'].strip() or None,
            'korean_name': korean, 'korean_name_status': korean_status,
            'korean_name_source': korean_source,
            'korean_name_candidate': candidate['korean_candidate'] if candidate else None,
            'korean_candidate_status': candidate['status'] if candidate else None,
            'korean_candidate_source': ('https://librewiki.net/index.php?title=고유_이름이_있는_항성_목록&oldid=2014454'
                                        if candidate else None),
            'bayer_name_ko': bayer_name,
            'display_name': display_label(korean, name, bayer_name),
            'search_aliases': aliases.get(hip, []) if seed else [],
            'hip_astrometry': astrometry,
            'position_status': ('hip_j1991_25_system_level' if astrometry and
                                astrometry['ra_deg'] is not None and astrometry['dec_deg'] is not None
                                else 'not_available'),
            'component_identity': 'not_verified',
        })
    if len({x['id'] for x in result}) != len(result):
        raise ValueError('Duplicate IAU names')
    path = CAT / 'named_star_catalog_provisional.json'
    data = {'schema_version': 1, 'source_snapshot_date': '2026-12-07',
            'astrometry_reference': 'ICRS, J1991.25; Hipparcos main catalogue',
            'component_warning': 'HIP positions are not verified as IAU named components.',
            'distribution_status': 'source rights review required', 'items': result}
    with path.open('w', encoding='utf-8') as handle:
        json.dump(data, handle, ensure_ascii=False, separators=(',', ':'))
        handle.write('\n')
    print('catalog entries:', len(result))
    print('korean statuses:', dict(Counter(x['korean_name_status'] for x in result)))
    print('position statuses:', dict(Counter(x['position_status'] for x in result)))
    print('bytes:', path.stat().st_size)

if __name__ == '__main__':
    main()
