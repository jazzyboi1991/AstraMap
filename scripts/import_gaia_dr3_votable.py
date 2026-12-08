#!/usr/bin/env python3
"""Convert a Gaia Archive VOTable result into a checked CSV (stdlib only)."""

import base64
import csv
import gzip
import struct
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAPPING = ROOT / "data/processed/astronomy/catalog/gaia_dr3_hipparcos2_best_neighbour.csv"
OUTPUT = ROOT / "data/raw/astronomy/gaia_dr3/source_measurements.csv"
SIZES = {"long": 8, "double": 8, "float": 4, "short": 2, "int": 4,
         "boolean": 1, "unsignedByte": 1, "byte": 1}
STRUCTS = {"long": ">q", "double": ">d", "float": ">f", "short": ">h",
           "int": ">i", "unsignedByte": ">B", "byte": ">b"}


def local_name(tag):
    return tag.rsplit("}", 1)[-1]


def parse_binary2(table):
    fields = [field.attrib for field in table if local_name(field.tag) == "FIELD"]
    binary = next(node for node in table.iter() if local_name(node.tag) == "BINARY2")
    stream = next(node for node in binary.iter() if local_name(node.tag) == "STREAM")
    payload = base64.b64decode("".join((stream.text or "").split()))
    if stream.attrib.get("compression") == "gzip":
        payload = gzip.decompress(payload)
    null_bytes = (len(fields) + 7) // 8
    row_size = null_bytes + sum(SIZES[f["datatype"]] for f in fields)
    if row_size == 0 or len(payload) % row_size:
        raise ValueError("VOTable BINARY2 payload has an incomplete row")

    rows = []
    offset = 0
    while offset < len(payload):
        nulls = payload[offset:offset + null_bytes]
        offset += null_bytes
        row = {}
        for i, field in enumerate(fields):
            datatype = field["datatype"]
            size = SIZES[datatype]
            raw = payload[offset:offset + size]
            offset += size
            is_null = bool(nulls[i // 8] & (0x80 >> (i % 8)))
            if is_null:
                value = None
            elif datatype == "boolean":
                value = {ord("T"): True, ord("F"): False, ord("?"): None}.get(raw[0])
            else:
                value = struct.unpack(STRUCTS[datatype], raw)[0]
            row[field["name"]] = value
        rows.append(row)
    return fields, rows


def main():
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if source is None:
        raise SystemExit("Usage: import_gaia_dr3_votable.py <result.vot>")
    root = ET.parse(source).getroot()
    infos = [el.attrib for el in root.iter() if local_name(el.tag) == "INFO"]
    status = next((i.get("value") for i in infos if i.get("name") == "QUERY_STATUS"), None)
    query = next((i.get("value", "") for i in infos if i.get("name") == "QUERY"), "")
    if status != "OK" or "gaiadr3.gaia_source" not in query.lower():
        raise ValueError(f"Not a successful Gaia DR3 gaia_source result: {status}")

    tables = [el for el in root.iter() if local_name(el.tag) == "TABLE"]
    if len(tables) != 1:
        raise ValueError(f"Expected one results table, got {len(tables)}")
    fields, rows = parse_binary2(tables[0])
    expected_columns = {"source_id", "ra", "dec", "pmra", "pmdec", "parallax",
                        "astrometric_params_solved", "ruwe"}
    actual_columns = {field["name"] for field in fields}
    if not expected_columns.issubset(actual_columns):
        raise ValueError(f"Missing expected columns: {expected_columns - actual_columns}")
    source_ids = [int(row["source_id"]) for row in rows]
    if len(source_ids) != len(set(source_ids)):
        raise ValueError("Duplicate Gaia source_id in result")

    with MAPPING.open(encoding="utf-8", newline="") as handle:
        expected_ids = {int(row["gaia_dr3_source_id"]) for row in csv.DictReader(handle)
                        if row["gaia_dr3_source_id"]}
    actual_ids = set(source_ids)
    if actual_ids != expected_ids:
        raise ValueError(f"Source ID mismatch: missing={len(expected_ids-actual_ids)}, "
                         f"unexpected={len(actual_ids-expected_ids)}")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    columns = [field["name"] for field in fields]
    with OUTPUT.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=columns)
        writer.writeheader()
        writer.writerows(rows)
    print(f"Converted {len(rows)} verified DR3 source rows to {OUTPUT}")


if __name__ == "__main__":
    main()
