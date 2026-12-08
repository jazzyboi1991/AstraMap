#!/usr/bin/env python3
"""Reconcile a saved Wikidata Bayer lookup without resolving ambiguous systems."""
import csv
import json
from collections import defaultdict
from pathlib import Path

from compare_wikidata_star_names import bayer_key

ROOT = Path(__file__).resolve().parents[1]
CAT = ROOT / 'data/processed/astronomy/catalog'


def simbad_id(value):
    key = bayer_key(value)
    if not key:
        return None
    letter, number, _ = key
    return '* ' + letter + (f'{number:02d}' if number is not None else '') + ' ' + value.split()[-1]


def resolve(iau_names, matches):
    if len(set(iau_names)) != 1:
        return 'ambiguous_iau_designation'
    items = {x[0] for x in matches}
    if len(items) > 1:
        return 'ambiguous_wikidata_item'
    labels = {x[1] for x in matches if x[1]}
    if len(labels) > 1:
        return 'ambiguous_korean_label'
    if not labels:
        return 'no_korean_label'
    return 'unique_bayer_label'


def other_id(row):
    value = row['Bayer ID'].strip()
    parts = value.split()
    return '* ' + value if len(parts) == 2 and parts[0].isdigit() else row['Designation'].strip()


def write_other_evidence(iau):
    with (CAT / 'wikidata_other_ids_20261207.json').open(encoding='utf8') as f:
        lookup = json.load(f)
    names, matches = defaultdict(list), defaultdict(list)
    for row in iau:
        names[other_id(row)].append(row)
    for row in lookup['rows']:
        matches[row['sid']['value']].append(row)
    result = []
    for sid in lookup['ids']:
        found = matches[sid]
        labels = [x for x in found if 'ko' in x]
        status = ('unique_label' if len(names[sid]) == 1 and
                  len({x['item']['value'] for x in found}) == 1 and len(labels) == 1
                  else 'review_required')
        for row in names[sid]:
            result.append({'iau_name': row['proper names'], 'hip': row['HIP'],
                           'source_identifier': sid, 'status': status,
                           'wikidata_item': labels[0]['item']['value'].replace('http://', 'https://') if status == 'unique_label' else '',
                           'korean_label': labels[0]['ko']['value'] if status == 'unique_label' else '',
                           'component_identity': 'not_verified'})
    with (CAT / 'wikidata_other_ids_evidence_20261207.csv').open('w', encoding='utf8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(result[0])); w.writeheader(); w.writerows(result)


def main():
    with (ROOT / 'data/raw/astronomy/iau_wgsn/star_names_table.csv').open(encoding='utf8', newline='') as f:
        iau = list(csv.DictReader(f))
    sid_names = defaultdict(list)
    for row in iau:
        sid = simbad_id(row['Bayer ID'])
        if sid:
            sid_names[sid].append(row['proper names'])
    with (CAT / 'star_identity_comparison.csv').open(encoding='utf8', newline='') as f:
        candidates = list(csv.DictReader(f))
    received, statuses, matches = set(), {}, defaultdict(list)
    with (CAT / 'wikidata_bayer_lookup_20261207.jsonl').open(encoding='utf8') as f:
        for line in f:
            batch = json.loads(line)
            for sid in batch['batch']:
                received.add(sid)
                statuses[sid] = batch['status']
            for row in batch['rows']:
                matches[row['sid']['value']].append((row['item']['value'].replace('http://', 'https://'), row.get('ko', {}).get('value', '')))
    results = []
    for row in candidates:
        sid = simbad_id(row['iau_bayer'])
        found = matches[sid]
        if not sid:
            status = 'no_bayer_id'
        elif sid not in received or statuses.get(sid) != 'ok':
            status = 'lookup_unavailable'
        elif not found:
            status = 'no_wikidata_item'
        else:
            status = resolve(sid_names[sid], found)
        if status == 'unique_bayer_label':
            item, label = next((a, b) for a, b in found if b)
        else:
            item, label = '', ''
        results.append({'hip': row['hip'], 'iau_name': row['iau_name'],
                        'iau_bayer': row['iau_bayer'], 'simbad_id': sid or '',
                        'lookup_status': status, 'wikidata_item': item,
                        'wikidata_korean_label': label, 'component_status': 'not_verified'})
    with (CAT / 'wikidata_bayer_evidence_20261207.csv').open('w', encoding='utf8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(results[0])); w.writeheader(); w.writerows(results)
    write_other_evidence(iau)
    from collections import Counter
    print(dict(Counter(r['lookup_status'] for r in results)))


if __name__ == '__main__':
    main()
