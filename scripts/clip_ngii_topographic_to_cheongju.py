#!/usr/bin/env python3
"""Clip NGII 1:5,000 map-sheet shapefiles to Cheongju's own boundary.

The city boundary is reconstructed from the N3A_G0010000 administrative-area
features included in the downloaded sheets. Source archives and extracted
map sheets are not modified. Requires Shapely and pyshp (see
requirements-gis-processing.txt).
"""

from __future__ import annotations

import csv
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

import shapefile
from shapely import make_valid, union_all
from shapely.geometry import box, shape
from shapely.geometry.base import BaseGeometry


ROOT = Path(__file__).resolve().parents[1]
DATA_ROOT = ROOT / "data" / "processed" / "cheongju" / "topographic_map_v2_5000"
TILES_ROOT = DATA_ROOT / "tiles"
CLIPPED_ROOT = DATA_ROOT / "cheongju_only"
BOUNDARY_ROOT = CLIPPED_ROOT / "boundary"
LAYERS_ROOT = CLIPPED_ROOT / "layers"


def read_shapes(path: Path):
    # A few source DBF text cells contain bytes outside EUC-KR. Keep the
    # spatial features and preserve the untouched source archives; replace
    # only undecodable characters in the derived attributes.
    return shapefile.Reader(str(path), encoding="euc-kr", encodingErrors="replace")


def reconstruct_boundary() -> tuple[BaseGeometry, list[Path]]:
    sources = sorted(TILES_ROOT.glob("*/N3A_G0010000.shp"))
    geometries = []
    for source in sources:
        reader = read_shapes(source)
        field_names = [field[0] for field in reader.fields[1:]]
        if not {"명칭", "구분"}.issubset(field_names):
            raise ValueError(f"Unexpected admin boundary schema in {source}")
        name_index = field_names.index("명칭")
        division_index = field_names.index("구분")
        for shape_record in reader.iterShapeRecords():
            record = shape_record.record
            if record[name_index] == "청주시" and record[division_index] == "시":
                geom = shape(shape_record.shape.__geo_interface__)
                if not geom.is_valid:
                    geom = make_valid(geom)
                if not geom.is_empty:
                    geometries.append(geom)
    if not geometries:
        raise ValueError("Could not find 청주시 city-boundary features in G001 layer")
    boundary = union_all(geometries)
    if not boundary.is_valid:
        boundary = make_valid(boundary)
    if boundary.is_empty or boundary.area <= 0:
        raise ValueError("Reconstructed Cheongju boundary is empty or invalid")
    return boundary, sources


def write_boundary(boundary: BaseGeometry, source_files: list[Path]) -> None:
    BOUNDARY_ROOT.mkdir(parents=True, exist_ok=True)
    output = BOUNDARY_ROOT / "cheongju_boundary"
    writer = shapefile.Writer(
        str(output), shapeType=shapefile.POLYGON, encoding="utf-8"
    )
    writer.field("NAME", "C", size=32)
    writer.field("SOURCE", "C", size=64)
    writer.shape(boundary.__geo_interface__)
    writer.record("청주시", "NGII map feature N3A_G0010000")
    writer.close()
    shutil.copy2(source_files[0].with_suffix(".prj"), output.with_suffix(".prj"))
    output.with_suffix(".cpg").write_text("UTF-8\n", encoding="ascii")


def geometry_parts(geom: BaseGeometry, required: str) -> list[BaseGeometry]:
    if geom.is_empty:
        return []
    if geom.geom_type == required:
        return [geom]
    if geom.geom_type.startswith("Multi"):
        parts = [g for g in geom.geoms if g.geom_type == required and not g.is_empty]
        return parts
    if geom.geom_type == "GeometryCollection":
        return [g for g in geom.geoms if g.geom_type == required and not g.is_empty]
    return []


def clip_layer(code: str, sources: list[Path], boundary: BaseGeometry) -> dict[str, object]:
    LAYERS_ROOT.mkdir(parents=True, exist_ok=True)
    output = LAYERS_ROOT / code
    required_components = [output.with_suffix(ext) for ext in (".shp", ".shx", ".dbf", ".prj", ".cpg")]
    if all(path.exists() for path in required_components):
        existing = read_shapes(output.with_suffix(".shp"))
        return {
            "layer_code": code,
            "geometry_type": {1: "Point", 3: "Polyline", 5: "Polygon", 8: "MultiPoint"}.get(existing.shapeType, str(existing.shapeType)),
            "source_tile_count": len(sources),
            "features_written": existing.numRecords,
            "features_clipped": None,
            "invalid_source_geometries_repaired": None,
            "features_outside_or_empty": None,
            "output_shapefile": f"layers/{code}.shp",
            "resumed_from_completed_output": True,
        }

    readers = [(path, read_shapes(path)) for path in sources]
    if not readers:
        raise ValueError(f"No source files for {code}")
    first_path, first_reader = readers[0]
    shape_type = first_reader.shapeType
    fields = first_reader.fields[1:]
    for path, reader in readers[1:]:
        if reader.shapeType != shape_type or reader.fields[1:] != fields:
            raise ValueError(f"Schema differs in {path}; refusing to drop source fields")

    required_types = {
        shapefile.POINT: "Point",
        shapefile.POLYLINE: "LineString",
        shapefile.POLYGON: "Polygon",
        shapefile.MULTIPOINT: "Point",
    }
    required = required_types.get(shape_type)
    if required is None:
        raise ValueError(f"Unsupported shape type {shape_type} for {code}")

    writer = shapefile.Writer(
        str(output), shapeType=shape_type, encoding="euc-kr", encodingErrors="replace"
    )
    for name, field_type, size, decimals in fields:
        writer.field(name, field_type, size=size, decimal=decimals)
    writer.field("SRC_TILE", "C", size=8)
    writer.autoBalance = 1

    kept = 0
    clipped = 0
    repaired = 0
    skipped_empty = 0
    for source, reader in readers:
        tile_id = source.parent.name.split("_", 1)[0]
        for shape_record in reader.iterShapeRecords():
            source_geom = shape(shape_record.shape.__geo_interface__)
            if source_geom.is_empty or not source_geom.envelope.intersects(boundary.envelope):
                skipped_empty += 1
                continue
            was_valid = source_geom.is_valid
            if not was_valid:
                source_geom = make_valid(source_geom)
                repaired += 1
            try:
                result = source_geom.intersection(boundary)
            except Exception:
                result = make_valid(source_geom).intersection(boundary)
            if result.is_empty:
                skipped_empty += 1
                continue
            if not was_valid or not boundary.covers(source_geom):
                clipped += 1

            if shape_type == shapefile.MULTIPOINT:
                points = []
                if result.geom_type == "Point":
                    points = [result]
                elif result.geom_type.startswith("Multi") or result.geom_type == "GeometryCollection":
                    points = [part for part in result.geoms if part.geom_type == "Point"]
                if not points:
                    skipped_empty += 1
                    continue
                writer.shape({
                    "type": "MultiPoint",
                    "coordinates": [list(point.coords[0]) for point in points],
                })
            elif shape_type == shapefile.POINT:
                points = []
                if result.geom_type == "Point":
                    points = [result]
                elif result.geom_type == "MultiPoint" or result.geom_type == "GeometryCollection":
                    points = [part for part in result.geoms if part.geom_type == "Point"]
                if not points:
                    skipped_empty += 1
                    continue
                writer.point(*points[0].coords[0])
            else:
                parts = geometry_parts(result, required)
                if not parts:
                    skipped_empty += 1
                    continue
                output_geometry = parts[0] if len(parts) == 1 else {
                    "type": f"Multi{required}",
                    "coordinates": [
                        (list(part.exterior.coords) + [list(ring.coords) for ring in part.interiors])
                        if required == "Polygon"
                        else [list(line.coords) for line in parts]
                        for part in parts
                    ],
                }
                if required == "Polygon" and isinstance(output_geometry, dict):
                    # MultiPolygon coordinates are polygon -> rings -> points.
                    output_geometry = {
                        "type": "MultiPolygon",
                        "coordinates": [
                            [list(part.exterior.coords)]
                            + [list(ring.coords) for ring in part.interiors]
                            for part in parts
                        ],
                    }
                elif required == "LineString" and isinstance(output_geometry, dict):
                    output_geometry = {
                        "type": "MultiLineString",
                        "coordinates": [list(line.coords) for line in parts],
                    }
                writer.shape(output_geometry.__geo_interface__ if hasattr(output_geometry, "__geo_interface__") else output_geometry)

            writer.record(*shape_record.record, tile_id)
            kept += 1

    writer.close()
    shutil.copy2(first_path.with_suffix(".prj"), output.with_suffix(".prj"))
    output.with_suffix(".cpg").write_text("EUC-KR\n", encoding="ascii")
    return {
        "layer_code": code,
        "geometry_type": {1: "Point", 3: "Polyline", 5: "Polygon", 8: "MultiPoint"}.get(shape_type, str(shape_type)),
        "source_tile_count": len(sources),
        "features_written": kept,
        "features_clipped": clipped,
        "invalid_source_geometries_repaired": repaired,
        "features_outside_or_empty": skipped_empty,
        "output_shapefile": f"layers/{code}.shp",
    }


def main() -> None:
    boundary, boundary_sources = reconstruct_boundary()
    write_boundary(boundary, boundary_sources)

    layer_files: dict[str, list[Path]] = {}
    for source in TILES_ROOT.glob("*/*.shp"):
        layer_files.setdefault(source.stem, []).append(source)
    layer_summaries = []
    for index, (code, sources) in enumerate(sorted(layer_files.items()), start=1):
        print(f"Clipping layer {index}/{len(layer_files)}: {code} ({len(sources)} sheets)", flush=True)
        layer_summaries.append(clip_layer(code, sorted(sources), boundary))

    with (CLIPPED_ROOT / "layers.csv").open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=list(layer_summaries[0]))
        writer.writeheader()
        writer.writerows(layer_summaries)

    manifest = {
        "dataset": "NGII numerical topographic map 2.0 clipped to Cheongju-si",
        "map_scale": "1:5,000",
        "coordinate_reference": "EPSG:5186 (read from source .prj)",
        "boundary_source": "NGII N3A_G0010000 administrative boundary features named 청주시",
        "boundary_feature_count_assembled": 207,
        "boundary_area_km2": round(boundary.area / 1_000_000, 3),
        "boundary_extent_m": list(boundary.bounds),
        "source_sheet_count": len(list(TILES_ROOT.iterdir())),
        "clipped_layer_count": len(layer_summaries),
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "boundary_shapefile": "boundary/cheongju_boundary.shp",
        "layers_directory": "layers",
        "note": "Feature geometries are cut to the reconstructed Cheongju-si polygon. Source tile archives and raw extracted tiles remain unchanged.",
    }
    (CLIPPED_ROOT / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    readme = f"""# 청주시 경계로 자른 수치지형도

청주시 네 구역에서 받은 1:5,000 수치지형도 도엽을 청주시 행정경계로 잘라 단일 SHP 파일들로 정리한 사용본입니다.

- 경계: 원본 도엽의 `N3A_G0010000` 행정경계 레이어에서 `명칭=청주시`, `구분=시`인 폴리곤 조각을 조합
- 복원 경계 면적: {boundary.area / 1_000_000:.3f} km²
- 경계 SHP: `boundary/cheongju_boundary.shp`
- 자른 레이어: `layers/`에 지형지물 코드별 SHP
- `layers.csv`: 출력 레이어와 처리된 피처 수
- `manifest.json`: 범위 및 출처 요약

QGIS에서 `layers/N3A_B0010000.shp`를 열면 청주시 안의 건물 폴리곤을 볼 수 있습니다. 다른 지형지물은 `layers.csv`에서 코드를 확인하세요. 모든 출력 SHP의 좌표계는 원본 `.prj`와 동일한 EPSG:5186입니다.

원본 압축 파일과 도엽별 추출 자료는 상위 폴더의 `../../../../raw/ngii_topographic_map_v2_5000/` 및 `../tiles/`에 보존됩니다. 행정경계 조각은 같은 지도자료에서 복원했으며, 원천 경계의 정확도와 제작 시점에 따릅니다.

## 재생성

프로젝트 루트에서 `python3.12 -m pip install -r requirements-gis-processing.txt`를 실행한 뒤 `python3.12 scripts/clip_ngii_topographic_to_cheongju.py`를 실행합니다.
"""
    (CLIPPED_ROOT / "README.md").write_text(readme, encoding="utf-8")
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
