#!/usr/bin/env python3
"""Create an exact search index without promoting unreviewed names."""
import json
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAT = ROOT / 'data/processed/astronomy/catalog'


def normalize(value):
    return ''.join(unicodedata.normalize('NFC', value).casefold().split())


def build_index(items, reviewed_aliases=()):
    index = {}

    def add(term, item, kind, source):
        key = normalize(term)
        if not key:
            return
        row = {'id': item['id'], 'term': term, 'kind': kind, 'source': source}
        matches = index.setdefault(key, [])
        if row not in matches:
            matches.append(row)

    for item in items:
        add(item['iau_name'], item, 'iau_name', 'IAU WGSN')
        if item['hip'] is not None:
            add('HIP ' + str(item['hip']), item, 'hip', 'Hipparcos')
        if item['korean_name']:
            add(item['korean_name'], item, item['korean_name_status'], item['korean_name_source'])
        if item.get('bayer_name_ko'):
            add(item['bayer_name_ko'], item, 'bayer_name_ko', 'IAU WGSN; 한국어 별자리명 자료')
        for alias in item['search_aliases']:
            add(alias['text'], item, 'alias', alias['source'])
    for alias in reviewed_aliases:
        key = normalize(alias['term'])
        row = {field: alias[field] for field in ('id', 'term', 'kind', 'source', 'identity_source', 'scope')}
        matches = index.setdefault(key, [])
        if row not in matches:
            matches.append(row)
    return dict(sorted(index.items()))


def main():
    with (CAT / 'named_star_catalog_provisional.json').open(encoding='utf-8') as f:
        catalog = json.load(f)
    with (CAT / 'special_star_search.json').open(encoding='utf-8') as f:
        special = json.load(f)
    valid_ids = {x['id'] for x in catalog['items']} | {x['id'] for x in special['targets']}
    invalid = {a['id'] for a in special['aliases']} - valid_ids
    if invalid:
        raise ValueError(f'Unknown special target IDs: {sorted(invalid)}')
    result = {'schema_version': 1, 'source_snapshot_date': catalog['source_snapshot_date'],
              'normalization': 'Unicode NFC, casefold, remove whitespace',
              'supplemental_targets_file': 'special_star_search.json',
              'index': build_index(catalog['items'], special['aliases'])}
    with (CAT / 'star_search_index_provisional.json').open('w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('검색어:', len(result['index']), '천체:', len(catalog['items']))


if __name__ == '__main__':
    main()
