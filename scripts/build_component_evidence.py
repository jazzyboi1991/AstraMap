#!/usr/bin/env python3
"""Compare an archived IAU table with the current IAU and Hipparcos snapshots."""
import csv
import math
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/astronomy/iau_wgsn'
CAT = ROOT / 'data/processed/astronomy/catalog'
MISSING = {'', '-', '_', '–', '—'}


class Tables(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.row = None
        self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == 'tr':
            self.row = []
        elif tag in ('td', 'th') and self.row is not None:
            self.cell = ''

    def handle_data(self, data):
        if self.cell is not None:
            self.cell += data

    def handle_endtag(self, tag):
        if tag in ('td', 'th') and self.cell is not None:
            self.row.append(' '.join(self.cell.split()))
            self.cell = None
        elif tag == 'tr' and self.row is not None:
            self.rows.append(self.row)
            self.row = None


def angular_difference(ra1, dec1, ra2, dec2):
    try:
        ra1, dec1, ra2, dec2 = map(float, (ra1, dec1, ra2, dec2))
    except (TypeError, ValueError):
        return None
    if not all(math.isfinite(v) for v in (ra1, dec1, ra2, dec2)) or not (-90 <= dec1 <= 90 and -90 <= dec2 <= 90):
        return None
    d1, d2 = math.radians(dec1), math.radians(dec2)
    d_ra = math.radians(ra1 - ra2)
    h = math.sin((d1 - d2) / 2) ** 2 + math.cos(d1) * math.cos(d2) * math.sin(d_ra / 2) ** 2
    return math.degrees(2 * math.asin(min(1, math.sqrt(max(0, h))))) * 3600


def classify(current_id, historical_id, component, wds, ccdm, hip_components, separation_arcsec=None, bayer_same=False):
    if not current_id or not historical_id or current_id.casefold() != historical_id.casefold():
        if (component not in MISSING and bayer_same and wds not in MISSING and wds == ccdm
                and separation_arcsec is not None and separation_arcsec <= 5):
            status = 'historical_corroborated_alternative_identifier'
        else:
            status = 'identifier_mismatch_review'
    elif separation_arcsec is not None and separation_arcsec > 5:
        status = 'coordinate_disagreement_review'
    elif component in MISSING:
        status = 'not_specified'
    else:
        status = 'historical_explicit'
    if wds in MISSING or ccdm in MISSING:
        system = 'not_comparable'
    else:
        system = 'match' if wds == ccdm else 'different'
    return {'name_component_status': status, 'system_id_check': system,
            'measurement_component_status': 'not_verified'}


def main():
    parser = Tables()
    parser.feed((RAW / 'naming_stars_ursa_2022_snapshot.html').read_text(encoding='utf-8'))
    header = ['IAU Name', 'Designation', 'ID', 'Const.', '#', 'WDS_J', 'Vmag', 'RA(J2000)', 'Dec(J2000)', 'Approval Date']
    if header not in parser.rows:
        raise ValueError('Expected archived IAU table was not found')
    start = parser.rows.index(header) + 1
    records = []
    for row in parser.rows[start:]:
        if len(row) != 10:
            break
        records.append(dict(zip(header, row)))
    historical = {}
    for row in records:
        key = row['IAU Name'].casefold()
        if key in historical:
            raise ValueError('Duplicate historical name: ' + row['IAU Name'])
        historical[key] = row
    with (RAW / 'star_names_table.csv').open(encoding='utf-8', newline='') as f:
        current = {row['proper names'].casefold(): row for row in csv.DictReader(f)}
    with (CAT / 'hipparcos_components_321.csv').open(encoding='utf-8', newline='') as f:
        hip = list(csv.DictReader(f))
    out = []
    for row in hip:
        name = row['iau_name']
        now = current[name.casefold()]
        old = historical.get(name.casefold())
        if old is None:
            status = {'name_component_status': 'not_in_historical_snapshot',
                      'system_id_check': 'not_comparable', 'measurement_component_status': 'not_verified'}
        else:
            separation = angular_difference(now['RA'], now['DEC'], old['RA(J2000)'], old['Dec(J2000)'])
            historical_bayer = old['ID'] + ' ' + old['Const.']
            bayer_same = historical_bayer.strip() == now['Bayer ID'].strip()
            status = classify(now['Designation'], old['Designation'], old['#'],
                              old['WDS_J'], row['hip_ccdm'], row['hip_components'], separation, bayer_same)
        separation = angular_difference(now['RA'], now['DEC'], old['RA(J2000)'], old['Dec(J2000)']) if old else None
        out.append({'hip': row['hip'], 'iau_name': name,
                    'current_designation': now['Designation'],
                    'historical_designation': old['Designation'] if old else '',
                    'historical_component': old['#'] if old and old['#'] not in MISSING else '',
                    'historical_wds': old['WDS_J'] if old and old['WDS_J'] not in MISSING else '',
                    'hip_ccdm': row['hip_ccdm'], 'hip_components': row['hip_components'],
                    'hip_component_solutions': row['component_solution_ids'],
                    'catalog_coordinate_difference_arcsec': round(separation, 3) if separation is not None else '',
                    'coordinate_review': 'over_5_arcsec_review' if separation is not None and separation > 5 else ('not_comparable' if separation is None else 'within_5_arcsec'),
                    **status})
    if len(out) != 321:
        raise ValueError(f'Unexpected candidate count: {len(out)}')
    with (CAT / 'iau_historical_component_evidence.csv').open('w', encoding='utf-8', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=list(out[0])); writer.writeheader(); writer.writerows(out)
    flagged = [row for row in out if row['coordinate_review'] == 'over_5_arcsec_review']
    required = {int(row['hip']) for row in flagged}
    positions = {}
    with (ROOT / 'data/raw/astronomy/hipparcos_esa_1997/hip_main.dat').open(encoding='ascii') as f:
        for line in f:
            number = int(line[8:14])
            if number in required:
                positions[number] = (line[51:63].strip(), line[64:76].strip())
    if required != positions.keys():
        raise ValueError('Flagged HIP entries are missing from the main catalogue')
    conflicts = []
    for row in flagged:
        entry = current[row['iau_name'].casefold()]
        ra, dec = positions[int(row['hip'])]
        conflicts.append({'iau_name': row['iau_name'], 'hip': row['hip'],
                          'current_catalog_ra': entry['RA'], 'current_catalog_dec': entry['DEC'],
                          'hip_ra_j1991_25': ra, 'hip_dec_j1991_25': dec,
                          'historical_current_difference_arcsec': row['catalog_coordinate_difference_arcsec'],
                          'decision': 'do_not_use_iau_table_coordinates_pending_review'})
    fields = ['iau_name', 'hip', 'current_catalog_ra', 'current_catalog_dec',
              'hip_ra_j1991_25', 'hip_dec_j1991_25', 'historical_current_difference_arcsec', 'decision']
    with (CAT / 'iau_coordinate_conflicts.csv').open('w', encoding='utf-8', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields); writer.writeheader(); writer.writerows(conflicts)
    print('Archived entries:', len(records), 'candidate results:', len(out), Counter(x['name_component_status'] for x in out))


if __name__ == '__main__':
    main()
