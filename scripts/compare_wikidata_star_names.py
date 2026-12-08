#!/usr/bin/env python3
"""Compare candidate names with Wikidata labels, without promoting candidates."""
import csv
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'data/processed/astronomy/catalog'
SOURCE = CATALOG / 'korean_star_names_candidates.csv'
OUT = CATALOG / 'wikidata_star_name_comparison.csv'
ENDPOINT = 'https://query.wikidata.org/sparql'

def norm(value):
    return re.sub(r'\s+', ' ', value.strip().lower())

GREEK = dict(zip('αβγδεζηθικλμνξοπρστυφχψω',
                 'alf bet gam del eps zet eta tet iot kap lam mu nu ksi omi pi rho sig tau ups phi khi psi ome'.split()))
GREEK['ϕ'] = 'phi'

def bayer_key(value, simbad=False):
    if simbad:
        match = re.fullmatch(r'\*\s*([a-z]{2,3})(\d{0,2})\s+([a-z]{3})', norm(value))
        if match:
            letter, number, constellation = match.groups()
            return (letter, int(number) if number else None, constellation)
    else:
        match = re.fullmatch(r'([α-ωϕ])\s*(\d*)\s+([A-Za-z]{3})', value.strip())
        if match and match[1] in GREEK:
            return (GREEK[match[1]], int(match[2]) if match[2] else None, match[3].lower())
    return None

def main():
    with SOURCE.open(encoding='utf-8', newline='') as f:
        rows = [r for r in csv.DictReader(f) if r['hip'].isdigit() and r['iau_name']]
    iau_file = ROOT / 'data/raw/astronomy/iau_wgsn/star_names_table.csv'
    with iau_file.open(encoding='utf-8', newline='') as f:
        iau = {norm(r['proper names']): r for r in csv.DictReader(f)}
    with (CATALOG / 'star_identity_comparison.csv').open(encoding='utf-8', newline='') as f:
        identities = {(r['hip'], r['iau_name']): r for r in csv.DictReader(f)}
    results = []
    for start in range(0, len(rows), 20):
        batch = rows[start:start + 20]
        values = ' '.join(json.dumps(r['iau_name'], ensure_ascii=False) + '@en' for r in batch)
        query = ('SELECT ?en ?item ?ko ?simbad WHERE { VALUES ?en { ' + values +
                 ' } ?item rdfs:label ?en; wdt:P3083 ?simbad. '
                 'OPTIONAL { ?item rdfs:label ?ko. FILTER(LANG(?ko)="ko") } }')
        url = ENDPOINT + '?' + urllib.parse.urlencode({'query': query, 'format': 'json'})
        req = urllib.request.Request(url, headers={'User-Agent': 'AstraMapCatalogReview/1.0 (catalog validation)'})
        with urllib.request.urlopen(req, timeout=35) as response:
            bindings = json.load(response)['results']['bindings']
        for row in batch:
            source = iau[norm(row['iau_name'])]
            designation = norm(source['Designation'])
            matches = [b for b in bindings if b['en']['value'] == row['iau_name']]
            if not matches:
                results.append({'hip': row['hip'], 'iau_name': row['iau_name'],
                    'korean_candidate': row['korean_candidate'], 'iau_designation': source['Designation'],
                    'wikidata_item': '', 'wikidata_simbad_id': '', 'wikidata_korean_label': '',
                    'designation_check': 'no_result', 'bayer_id_check': 'no_result', 'label_check': 'missing'})
            for b in matches:
                simbad = b['simbad']['value']
                exact_id = norm(simbad) == designation and bool(designation)
                expected = bayer_key(identities[(row['hip'], row['iau_name'])]['iau_bayer'])
                actual = bayer_key(simbad, simbad=True)
                bayer_check = 'match' if expected and expected == actual else 'not_exact_or_unavailable'
                ko = b.get('ko', {}).get('value', '')
                results.append({'hip': row['hip'], 'iau_name': row['iau_name'],
                    'korean_candidate': row['korean_candidate'], 'iau_designation': source['Designation'],
                    'wikidata_item': b['item']['value'].replace('http://', 'https://'),
                    'wikidata_simbad_id': simbad, 'wikidata_korean_label': ko,
                    'designation_check': 'exact' if exact_id else 'unverified',
                    'bayer_id_check': bayer_check,
                    'label_check': ('exact' if norm(ko) == norm(row['korean_candidate']) else 'different') if ko else 'missing'})
        print(f'{min(start + 20, len(rows))}/{len(rows)}', file=sys.stderr, flush=True)
        time.sleep(0.2)
    fields = ['hip','iau_name','korean_candidate','iau_designation','wikidata_item','wikidata_simbad_id','wikidata_korean_label','designation_check','bayer_id_check','label_check']
    with OUT.open('w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=fields); w.writeheader(); w.writerows(results)
    print(f'{len(results)} matches written to {OUT}')

if __name__ == '__main__':
    main()
