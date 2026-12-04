#!/usr/bin/env python3
"""Organize and extract NGII numerical topographic map 2.0 archives.

Source archives and their XML metadata are kept under data/raw. Extracted
shapefiles are grouped by map sheet under data/processed, with one OGR VRT
union per feature layer so GIS software can open all downloaded sheets as a
single virtual layer without duplicating the source data.
"""

from __future__ import annotations

import csv
import json
import os
import shutil
import struct
import xml.etree.ElementTree as ET
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from zipfile import ZipFile


PROJECT_ROOT = Path(__file__).resolve().parents[1]
RAW_ROOT = PROJECT_ROOT / "data" / "raw"
ARCHIVE_ROOT = RAW_ROOT / "ngii_topographic_map_v2_5000" / "archives"
METADATA_ROOT = RAW_ROOT / "ngii_topographic_map_v2_5000" / "metadata"
PROCESSED_ROOT = (
    PROJECT_ROOT / "data" / "processed" / "cheongju" / "topographic_map_v2_5000"
)
TILES_ROOT = PROCESSED_ROOT / "tiles"
VRT_ROOT = PROCESSED_ROOT / "virtual_layers"


def move_sources() -> None:
    ARCHIVE_ROOT.mkdir(parents=True, exist_ok=True)
    METADATA_ROOT.mkdir(parents=True, exist_ok=True)
    for source in sorted(RAW_ROOT.glob("(B010)*.zip")):
        destination = ARCHIVE_ROOT / source.name
        if destination.exists():
            raise FileExistsError(f"Both source archive locations contain {source.name}")
        shutil.move(str(source), str(destination))
    for source in sorted(RAW_ROOT.glob("(B010)*.xml")):
        destination = METADATA_ROOT / source.name
        if destination.exists():
            raise FileExistsError(f"Both metadata locations contain {source.name}")
        shutil.move(str(source), str(destination))


def xml_values(path: Path) -> dict[str, str | None]:
    root = ET.parse(path).getroot()
    return {child.tag: child.text for child in root}


def safe_member_path(root: Path, member_name: str) -> Path:
    member = PurePosixPath(member_name)
    if member.is_absolute() or ".." in member.parts:
        raise ValueError(f"Unsafe path in archive: {member_name}")
    target = root.joinpath(*member.parts).resolve()
    if os.path.commonpath([str(root.resolve()), str(target)]) != str(root.resolve()):
        raise ValueError(f"Archive member escapes extraction folder: {member_name}")
    return target


def shp_geometry_type(path: Path) -> str:
    # ESRI Shapefile header: shape type is the little-endian uint32 at byte 32.
    labels = {
        0: "Null",
        1: "Point",
        3: "Polyline",
        5: "Polygon",
        8: "MultiPoint",
        11: "PointZ",
        13: "PolylineZ",
        15: "PolygonZ",
        18: "MultiPointZ",
        21: "PointM",
        23: "PolylineM",
        25: "PolygonM",
        28: "MultiPointM",
        31: "MultiPatch",
    }
    with path.open("rb") as f:
        header = f.read(36)
    if len(header) < 36:
        return "Invalid"
    return labels.get(struct.unpack("<I", header[32:36])[0], "Unknown")


def main() -> None:
    move_sources()
    TILES_ROOT.mkdir(parents=True, exist_ok=True)
    VRT_ROOT.mkdir(parents=True, exist_ok=True)

    archives = sorted(ARCHIVE_ROOT.glob("(B010)*.zip"))
    if not archives:
        raise FileNotFoundError(f"No (B010)*.zip archives in {ARCHIVE_ROOT}")

    metadata_by_stem = {
        xml.stem: xml for xml in METADATA_ROOT.glob("(B010)*.xml")
    }
    sheet_records: list[dict[str, object]] = []
    layer_sources: dict[str, list[tuple[str, Path]]] = defaultdict(list)
    total_uncompressed = 0

    for archive in archives:
        metadata_path = metadata_by_stem.get(archive.stem)
        if metadata_path is None:
            raise FileNotFoundError(f"Missing paired XML metadata for {archive.name}")
        meta = xml_values(metadata_path)
        if meta.get("지도종류코드") != "수치지도2.0" or meta.get("축척코드") != "1:5,000":
            raise ValueError(f"Unexpected map type/scale in {metadata_path.name}")

        sheet_id = str(meta.get("도엽번호") or archive.stem.split("_")[1])
        sheet_name = str(meta.get("도엽명") or "unknown")
        folder_name = f"{sheet_id}_{sheet_name}"
        tile_dir = TILES_ROOT / folder_name
        tile_dir.mkdir(parents=True, exist_ok=True)

        with ZipFile(archive) as zf:
            members = [m for m in zf.infolist() if not m.is_dir()]
            total_uncompressed += sum(m.file_size for m in members)
            for item in members:
                safe_member_path(tile_dir, item.filename)
            zf.extractall(tile_dir)
            shp_files = sorted(tile_dir.rglob("*.shp"))
            if not shp_files:
                raise ValueError(f"No shapefiles in {archive.name}")
            for shp in shp_files:
                code = shp.stem
                if not code.startswith(("N3A_", "N3L_", "N3P_")):
                    continue
                companions = {p.suffix.lower() for p in shp.parent.glob(f"{code}.*")}
                missing = {".dbf", ".shx", ".prj"} - companions
                if missing:
                    raise ValueError(f"{shp} is missing components: {sorted(missing)}")
                layer_sources[code].append((folder_name, shp))

        sheet_records.append(
            {
                "map_sheet_id": sheet_id,
                "map_sheet_name": sheet_name,
                "archive": archive.name,
                "metadata_xml": metadata_path.name,
                "map_type": meta.get("지도종류코드"),
                "scale": meta.get("축척코드"),
                "coordinate_reference": meta.get("좌표계구분코드"),
                "production_year": meta.get("제작년도"),
                "survey_year": meta.get("조사년도"),
                "notice_number": meta.get("고시번호"),
                "notice_date": meta.get("고시일자"),
                "project_number": meta.get("사업번호"),
                "zip_bytes": archive.stat().st_size,
                "extracted_directory": f"tiles/{folder_name}",
                "shapefile_count": len(shp_files),
            }
        )

    # One read-only virtual union per standardized NGII feature layer code.
    layer_records: list[dict[str, object]] = []
    for code, sources in sorted(layer_sources.items()):
        vrt = ET.Element("OGRVRTDataSource")
        union = ET.SubElement(vrt, "OGRVRTUnionLayer", {"name": code})
        ET.SubElement(union, "FieldStrategy").text = "Union"
        for index, (folder_name, shp_path) in enumerate(sorted(sources)):
            source_layer = ET.SubElement(
                union,
                "OGRVRTLayer",
                {"name": f"{code}_{index:03d}"},
            )
            relative_path = os.path.relpath(shp_path, VRT_ROOT).replace(os.sep, "/")
            ET.SubElement(
                source_layer, "SrcDataSource", {"relativeToVRT": "1"}
            ).text = relative_path
            ET.SubElement(source_layer, "SrcLayer").text = code

        ET.indent(vrt, space="  ")
        ET.ElementTree(vrt).write(
            VRT_ROOT / f"{code}.vrt", encoding="UTF-8", xml_declaration=True
        )
        first_source = sources[0][1]
        layer_records.append(
            {
                "layer_code": code,
                "tile_count": len(sources),
                "geometry_type": shp_geometry_type(first_source),
                "vrt_file": f"virtual_layers/{code}.vrt",
                "example_source": f"tiles/{sources[0][0]}/{first_source.name}",
            }
        )

    with (PROCESSED_ROOT / "map_sheets.csv").open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=list(sheet_records[0]))
        writer.writeheader()
        writer.writerows(sheet_records)
    with (PROCESSED_ROOT / "layers.csv").open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=list(layer_records[0]))
        writer.writeheader()
        writer.writerows(layer_records)

    manifest = {
        "dataset": "NGII numerical topographic map 2.0",
        "municipality": "Cheongju-si, Chungcheongbuk-do",
        "map_scale": "1:5,000",
        "map_sheet_count": len(sheet_records),
        "feature_layer_count": len(layer_records),
        "source_archive_count": len(archives),
        "source_metadata_count": len(metadata_by_stem),
        "production_years": sorted({str(r["production_year"]) for r in sheet_records}),
        "coordinate_reference_codes": sorted(
            {str(r["coordinate_reference"]) for r in sheet_records}
        ),
        "uncompressed_bytes": total_uncompressed,
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "source_archives": "../../../raw/ngii_topographic_map_v2_5000/archives",
        "source_metadata": "../../../raw/ngii_topographic_map_v2_5000/metadata",
        "tiles_directory": "tiles",
        "virtual_layers_directory": "virtual_layers",
        "note": (
            "Source map sheets were requested for Cheongju's four districts. "
            "The original map-sheet geometry is preserved and has not been clipped "
            "to the municipal boundary; edge sheets can include neighboring areas."
        ),
    }
    (PROCESSED_ROOT / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    readme = f"""# 청주시 수치지형도 Ver.2.0 (1:5,000)

국토지리정보원에서 청주시의 네 구역을 대상으로 받은 수치지형도 도엽을 정리한 자료입니다.

## 폴더 구성

- `tiles/`: 도엽별 원본 SHP 구성요소를 압축 해제한 폴더 ({len(sheet_records)}개 도엽)
- `virtual_layers/`: 동일 지형지물 코드의 모든 도엽을 하나로 연결하는 읽기 전용 OGR VRT ({len(layer_records)}개)
- `map_sheets.csv`: 도엽별 코드, 이름, 제작연도, 출처 ZIP 및 메타데이터
- `layers.csv`: 레이어 코드, 도엽 수, 도형 종류 및 VRT 경로
- `manifest.json`: 데이터셋 요약

원본 ZIP과 NGII XML 메타데이터는 `data/raw/ngii_topographic_map_v2_5000/`에 보존합니다.

## QGIS에서 사용

QGIS에서 `virtual_layers/`의 필요한 `.vrt` 파일을 열면 해당 코드의 피처를 모든 도엽에서 하나의 레이어처럼 볼 수 있습니다. 건물 폴리곤 레이어 코드는 `N3A_B0010000.vrt`입니다. VRT는 원본 SHP를 참조하므로 원본 `tiles/` 폴더를 이동하거나 이름을 바꾸면 안 됩니다.

전체 레이어 코드와 용도 확인에는 국토지리정보원 수치지도 레이어 설명서를 참고하세요. 좌표계 코드는 도엽 XML에 `GRS80`으로 기재되어 있으며, 정확한 EPSG 표기는 각 SHP의 `.prj`를 따릅니다.

## 범위와 한계

네 구역 신청에서 반환된 **도엽**을 그대로 보존했습니다. 도엽 경계는 행정경계와 일치하지 않으므로 일부 도엽에는 청주시 밖의 인접 지역도 포함될 수 있습니다. 이 묶음은 청주시 행정경계로 잘라내지 않았습니다. 앱에서 청주시만 정확히 사용하려면 별도 행정경계 폴리곤으로 클립해야 합니다.

이 자료는 2D 수치지형도입니다. 건물·도로·하천·등고선 등 여러 지형지물을 담지만, 모든 건물의 신뢰 가능한 3D 높이를 제공하는 모델은 아닙니다. 기존 VWorld 건물 높이 필드와 DEM은 각각 별도로 검증해 사용하세요.

## 출처 및 이용

출처: 국토교통부 국토지리정보원, 수치지도 Ver.2.0, 축척 1:5,000, 자료연도 2025. 국토지리정보원은 수치지도 Ver.2.0의 이용조건을 공공저작물 출처표시로 안내합니다. 배포나 가공 시 개별 자료의 이용조건과 출처표시를 확인하세요.
"""
    (PROCESSED_ROOT / "README.md").write_text(readme, encoding="utf-8")

    print(json.dumps(manifest, ensure_ascii=False, indent=2))
    print(f"Extracted files: {sum(p.is_file() for p in TILES_ROOT.rglob('*'))}")
    print(f"Virtual layers: {len(layer_records)}")


if __name__ == "__main__":
    main()
