#!/usr/bin/env python3
"""Build a conservative per-candidate review ledger from existing comparisons."""
import csv
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'data/processed/astronomy/catalog'

def read(name):
    with (ROOT / name).open(encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))

def main():
    candidates = [r for r in read('korean_star_names_candidates.csv') if r['hip'].isdigit()]
    identity = {(r['hip'], r['iau_name']): r for r in read('star_identity_comparison.csv')}
    secondary = {}
    for r in read('wikidata_star_name_comparison.csv'):
        secondary.setdefault((r['hip'], r['iau_name']), []).append(r)
    out = []
    for row in candidates:
        key = (row['hip'], row['iau_name'])
        ident = identity[key]
        wiki_bayer, iau_bayer = ident['wiki_bayer'], ident['iau_bayer']
        w = re.search(r'([α-ωϕ])\s*(\d*)', wiki_bayer)
        i = re.search(r'([α-ωϕ])\s*(\d*)', iau_bayer)
        if w and i and w[1] == i[1] and w[2] and i[2]:
            number = 'match' if w[2] == i[2] else 'mismatch'
        else:
            number = 'not_comparable'
        # Component suffix is detected only; there is no claim of a cross-match.
        component = bool(re.search(r'\s[A-Z][a-z]?[0-9]?(?:\s|$)', wiki_bayer))
        results = secondary.get(key, [])
        labels = sorted({r['label_check'] for r in results if r['wikidata_item']})
        out.append({'hip': row['hip'], 'iau_name': row['iau_name'],
            'korean_candidate': row['korean_candidate'], 'candidate_status': row['status'],
            'constellation_check': ident['constellation_check'],
            'bayer_base_check': ident['bayer_base_check'], 'bayer_number_check': number,
            'wiki_component_suffix_present': 'yes' if component else 'no',
            'component_identity': 'not_verified',
            'wikidata_label_checks': '|'.join(labels) if labels else 'no_result',
            'wikidata_exact_designation': 'yes' if any(r['designation_check'] == 'exact' for r in results) else 'no',
            'wikidata_bayer_match': 'yes' if any(r['bayer_id_check'] == 'match' for r in results) else 'no',
            'release_decision': 'hold_bayer_conflict' if row['status'] == 'bayer_disagreement_do_not_use' else 'review_required'})
    fields = list(out[0])
    with (ROOT / 'star_review_ledger.csv').open('w', encoding='utf-8', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields); writer.writeheader(); writer.writerows(out)
    print(f'{len(out)} candidate rows')

if __name__ == '__main__':
    main()
