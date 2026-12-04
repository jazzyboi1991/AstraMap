import json
import os
import shutil
import struct
import tempfile
import zipfile
from pathlib import Path

base = Path(__file__).resolve().parents[1]
source = base / "data/raw/AL_D010_43_20261109.zip"
outdir = base / "data/processed/cheongju"
outdir.mkdir(parents=True, exist_ok=True)
stem = "GIS건물통합정보_청주시_20261109"
target = "43110"

with zipfile.ZipFile(source) as archive:
    members = {Path(n).suffix.lower(): n for n in archive.namelist() if Path(n).suffix.lower() in {".shp", ".shx", ".dbf", ".prj", ".cpg"}}
    dbf_name = members[".dbf"]
    with archive.open(dbf_name) as dbf:
        first = dbf.read(32)
        nrows = struct.unpack("<I", first[4:8])[0]
        header_len = struct.unpack("<H", first[8:10])[0]
        record_len = struct.unpack("<H", first[10:12])[0]
        rest = dbf.read(header_len - 32)
        header = bytearray(first + rest)
        descriptor_count = (header_len - 33) // 32
        descriptors = [rest[i * 32:(i + 1) * 32] for i in range(descriptor_count)]
        names = [d[:11].split(bytes([0]))[0].decode("ascii") for d in descriptors]
        lengths = [d[16] for d in descriptors]
        if "A23" not in names:
            raise RuntimeError("A23 field missing")
        field_index = names.index("A23")
        field_offset = 1 + sum(lengths[:field_index])
        field_length = lengths[field_index]
        selected = []
        tmp = tempfile.NamedTemporaryFile(dir=outdir, delete=False)
        tmp_name = tmp.name
        for row_index in range(nrows):
            rec = dbf.read(record_len)
            code = rec[field_offset:field_offset + field_length].decode("ascii", "ignore").strip()
            if code == target:
                selected.append(row_index)
                tmp.write(rec)
        tmp.close()
    if not selected:
            raise RuntimeError(f"No records matched Cheongju source code {target}")
    header[4:8] = struct.pack("<I", len(selected))
    dbf_out = outdir / f"{stem}.dbf"
    with dbf_out.open("wb") as out:
        out.write(header)
        with open(tmp_name, "rb") as records:
            shutil.copyfileobj(records, out, 1024 * 1024)
        out.write(b"\x1a")
    os.unlink(tmp_name)

    selected_set = set(selected)
    shp_name = members[".shp"]
    shp_out = outdir / f"{stem}.shp"
    shx_out = outdir / f"{stem}.shx"
    with archive.open(shp_name) as shp, shp_out.open("w+b") as shp_dst:
        shp_header = shp.read(100)
        shp_dst.write(shp_header)
        index_entries = []
        output_index = 0
        xmin = ymin = float("inf")
        xmax = ymax = float("-inf")
        for row_index in range(nrows):
            rec_header = shp.read(8)
            if len(rec_header) != 8:
                raise RuntimeError(f"Unexpected SHP end at record {row_index}")
            content_words = struct.unpack(">i", rec_header[4:8])[0]
            content = shp.read(content_words * 2)
            if len(content) != content_words * 2:
                raise RuntimeError(f"Truncated SHP geometry at record {row_index}")
            if row_index in selected_set:
                shape_type = struct.unpack("<i", content[:4])[0]
                if shape_type in (3, 5, 13, 15, 23, 25, 31):
                    bxmin, bymin, bxmax, bymax = struct.unpack("<4d", content[4:36])
                elif shape_type == 1:
                    x, y = struct.unpack("<2d", content[4:20])
                    bxmin = bxmax = x
                    bymin = bymax = y
                else:
                    raise RuntimeError(f"Unsupported geometry type {shape_type}")
                xmin, ymin = min(xmin, bxmin), min(ymin, bymin)
                xmax, ymax = max(xmax, bxmax), max(ymax, bymax)
                offset_words = shp_dst.tell() // 2
                output_index += 1
                shp_dst.write(struct.pack(">i", output_index) + rec_header[4:8])
                shp_dst.write(content)
                index_entries.append((offset_words, content_words))
        if output_index != len(selected):
            raise RuntimeError(f"Geometry/DBF mismatch: {output_index} vs {len(selected)}")
        file_words = shp_dst.seek(0, os.SEEK_END) // 2
        shp_dst.seek(24)
        shp_dst.write(struct.pack(">i", file_words))
        shp_dst.seek(36)
        shp_dst.write(struct.pack("<4d", xmin, ymin, xmax, ymax))

    with archive.open(members[".shx"]) as shx:
        shx_header = bytearray(shx.read(100))
    shx_header[24:28] = struct.pack(">i", 50 + 4 * len(index_entries))
    with shx_out.open("wb") as out:
        out.write(shx_header)
        for offset, content_words in index_entries:
            out.write(struct.pack(">ii", offset, content_words))

    for suffix in (".prj", ".cpg"):
        if suffix in members:
            (outdir / f"{stem}{suffix}").write_bytes(archive.read(members[suffix]))

metadata = {
    "dataset": "VWorld GIS건물통합정보 SHP",
    "source_file": source.name,
    "source_date": "2026-11-09",
    "source_update_date": "2026-11-11",
    "downloaded_date": "2026-12-04",
    "source_region": "충청북도",
    "filter_field": "A23 (원천시도시군구코드)",
    "filter_value": target,
    "filter_validation": "A23=43110 yielded 229,804 records; 229,796 have 법정동명 containing 청주시 and 8 have blank A4 법정동명. Their A3 법정동코드 values are within the Cheongju code range.",
    "feature_count": len(selected),
    "quality_notes": "A16 height is present as numeric data on 229,780 records: 142,823 values are zero, 3 are negative, and 7 exceed 300 m. Validate units, sentinel values, and outliers before using for occlusion.",
    "license": "CC BY (출처표시)",
    "crs_note": "Source CRS files copied unchanged; VWorld metadata lists GRS80 / EPSG:5186 for this dataset version."
}
(outdir / f"{stem}.metadata.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Extracted {len(selected):,} Cheongju records to {outdir}")
