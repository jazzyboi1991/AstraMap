#!/usr/bin/env python3
"""Extract the first IAU names table from a previously saved HTML snapshot."""
import argparse
import csv
from pathlib import Path

from build_component_evidence import Tables

HEADER = ['proper names', 'NEC+', 'Designation', 'HIP', 'Bayer ID',
          'Simbad spelling', 'Constellation', 'Origin', 'Language', 'Reference',
          'Date of Adoption', 'image', 'image_source', 'RA', 'DEC', 'mag', 'band']


def extract(snapshot):
    parser = Tables()
    parser.feed(Path(snapshot).read_text(encoding='utf8'))
    if HEADER not in parser.rows:
        raise ValueError('Expected IAU names header was not found')
    start = parser.rows.index(HEADER) + 1
    output = []
    for row in parser.rows[start:]:
        if len(row) != len(HEADER) or row[0].strip().casefold() == 'proper names':
            break
        if not row[0].strip():
            raise ValueError('Name is empty')
        output.append(row)
    if not output or len({r[0].casefold() for r in output}) != len(output):
        raise ValueError('No rows or duplicate names')
    return output


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('snapshot')
    parser.add_argument('output')
    args = parser.parse_args()
    result = extract(args.snapshot)
    with Path(args.output).open('w', encoding='utf8', newline='') as f:
        writer = csv.writer(f); writer.writerow(HEADER); writer.writerows(result)
    print('IAU rows:', len(result))


if __name__ == '__main__':
    main()
