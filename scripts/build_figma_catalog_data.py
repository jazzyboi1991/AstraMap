#!/usr/bin/env python3
"""Generate the compact catalog consumed by the Figma Make mobile web app."""

import csv
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "data/processed/astronomy/catalog"
RAW = ROOT / "data/raw/astronomy"
OUTPUT = ROOT / "prototypes/figma_make/source/src/catalogData.ts"
OPENNGC = RAW / "openngc"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def constellation_centers():
    hip = {}
    with (RAW / "hipparcos_esa_1997/hip_main.dat").open(encoding="ascii") as handle:
        for line in handle:
            try:
                hip[int(line[8:14])] = (float(line[51:63]), float(line[64:76]))
            except (ValueError, IndexError):
                continue
    endpoints = {}
    with (RAW / "constellation_lines/western_segments.csv").open(encoding="utf-8", newline="") as handle:
        for row in csv.DictReader(handle):
            code = row["abbreviation"]
            values = endpoints.setdefault(code, set())
            for key in ("hip_start", "hip_end"):
                try:
                    values.add(int(row[key]))
                except ValueError:
                    pass
    centers = {}
    for code, ids in endpoints.items():
        points = [hip[star] for star in ids if star in hip]
        if not points:
            continue
        vectors = []
        for ra, dec in points:
            ra, dec = math.radians(ra), math.radians(dec)
            vectors.append((math.cos(dec) * math.cos(ra), math.cos(dec) * math.sin(ra), math.sin(dec)))
        x, y, z = (sum(v[i] for v in vectors) for i in range(3))
        centers[code] = {
            "ra_hours": (math.degrees(math.atan2(y, x)) % 360) / 15,
            "dec_degrees": math.degrees(math.atan2(z, math.hypot(x, y))),
            "member_count": len(points),
            "reference_epoch": "J1991.25",
        }
    return centers


def sexagesimal(value, hours=False):
    match = re.fullmatch(r"([+-]?\d+):([0-5]?\d):([0-5]?\d(?:\.\d+)?)", (value or "").strip())
    if not match:
        return None
    first, minute, second = match.groups()
    sign = -1 if first.startswith("-") else 1
    degree = abs(int(first)) + int(minute) / 60 + float(second) / 3600
    result = sign * degree
    return result * 15 if hours else result


def number(value):
    try:
        parsed = float(value)
        return parsed if math.isfinite(parsed) else None
    except (TypeError, ValueError):
        return None


def read_openngc():
    type_names = {
        "*Ass": "별무리", "OCl": "산개성단", "GCl": "구상성단", "Cl+N": "성단·성운",
        "G": "은하", "GPair": "은하쌍", "GTrpl": "은하 삼중체", "GGroup": "은하군",
        "PN": "행성상성운", "HII": "전리수소영역", "DrkN": "암흑성운", "EmN": "발광성운",
        "Neb": "성운", "RfN": "반사성운", "SNR": "초신성 잔해", "Nova": "신성", "Other": "기타 심원천체",
    }
    accepted = set(type_names)
    primary_messier = {"13", "31", "42", "44", "45"}
    output = []
    seen = set()
    counts = {}
    for filename in ("NGC.csv", "addendum.csv"):
        with (OPENNGC / filename).open(encoding="utf-8-sig", newline="") as handle:
            for row in csv.DictReader(handle, delimiter=";"):
                kind = row.get("Type", "").strip()
                if kind not in accepted:
                    continue
                ra, dec = sexagesimal(row.get("RA"), hours=True), sexagesimal(row.get("Dec"))
                if ra is None or dec is None or not -90 <= dec <= 90:
                    continue
                source_name = row["Name"].strip()
                key = source_name.casefold()
                if key in seen:
                    continue
                seen.add(key)
                messier = row.get("M", "").strip()
                messier = str(int(messier)) if messier.isdigit() else ""
                common = [part.strip() for part in row.get("Common names", "").split(",") if part.strip()]
                output.append([
                    source_name, ra / 15, dec, kind, row.get("Const", "").strip() or None,
                    number(row.get("V-Mag")), number(row.get("MajAx")), number(row.get("MinAx")),
                    number(row.get("SurfBr")), row.get("Hubble", "").strip() or None,
                    messier or None, row.get("NGC", "").strip() or None, row.get("IC", "").strip() or None,
                    common, row.get("Sources", "").strip(), messier in primary_messier,
                ])
                counts[kind] = counts.get(kind, 0) + 1
    return output, counts


def main():
    content = read_json(CATALOG / "encyclopedia_content_v1.json")
    stars = read_json(CATALOG / "star_encyclopedia_v1.json")["items"]
    centers = constellation_centers()

    solar = []
    for item in content["solar_system"]:
        if not item.get("sky_target_from_earth"):
            continue
        body = item["id"].split(":", 1)[1]
        solar.append({
            "id": body,
            "name": item["name_ko"],
            "english": item["name_en"],
            "code": body.upper(),
            "kind": {"sun": "항성", "moon": "자연위성"}.get(body, "행성"),
            "body": body,
            "description": item["description_ko"],
            "observationNote": item["observation_note_ko"],
            "descriptionSource": item["description_source"],
            "properties": item["physical_properties"],
            "spectralType": item.get("spectral_type"),
            "magnitude": item.get("visual_magnitude_v_at_1_au"),
        })

    named_stars = []
    for item in stars:
        astrometry = item.get("astrometry") or {}
        if astrometry.get("ra_deg") is None or astrometry.get("dec_deg") is None:
            continue
        epoch_match = re.search(r"\d{4}(?:\.\d+)?", str(astrometry.get("reference_epoch") or ""))
        name = item.get("display_name") or item["name_iau"]
        safe_id = {"Sirius": "sirius", "Betelgeuse": "betelgeuse"}.get(item["name_iau"], f"star:{item['name_iau']}")
        named_stars.append({
            "id": safe_id,
            "name": name,
            "english": item["name_iau"],
            "code": item.get("iau_designation") or (f"HIP {item['hip']}" if item.get("hip") else "IAU WGSN"),
            "kind": f"{(item.get('constellation') or {}).get('name_ko') or '하늘'}의 별",
            "description": item.get("description_ko") or f"{item['name_iau']}은(는) IAU 항성명 목록에 등록된 항성입니다.",
            "observationNote": item.get("observation_note_ko") or "관측 가능 여부는 시각, 고도, 날씨와 주변 밝기에 따라 달라집니다.",
            "raHours": astrometry["ra_deg"] / 15,
            "decDegrees": astrometry["dec_deg"],
            "coordinateEpoch": float(epoch_match.group(0)) if epoch_match else 2000.0,
            "distanceLy": (item.get("distance_pc") * 3.261563777) if item.get("distance_pc") and item["distance_pc"] > 0 else None,
            "epoch": astrometry.get("reference_epoch"),
            "source": astrometry.get("source"),
            "hip": item.get("hip"),
            "constellation": (item.get("constellation") or {}).get("name_ko"),
            "spectralType": item.get("spectral_type"),
            "magnitude": (item.get("photometry") or {}).get("johnson_v_mag"),
            "parallaxMas": astrometry.get("parallax_mas"),
            "parallaxErrorMas": astrometry.get("parallax_error_mas"),
            "properMotionRa": astrometry.get("pm_ra_cosdec_mas_per_year"),
            "properMotionDec": astrometry.get("pm_dec_mas_per_year"),
            "bayer": item.get("bayer_or_catalog_designation"),
            "componentNote": item.get("component_scope_note_ko"),
        })

    constellations = []
    for item in content["constellations"]:
        center = centers.get(item["abbreviation"])
        if not center:
            continue
        constellations.append({
            "id": f"constellation:{item['abbreviation']}",
            "name": item["name_ko"],
            "english": item["latin_name"],
            "code": item["abbreviation"],
            "kind": "별자리",
            "description": item["description_ko"],
            "observationNote": item["visibility_note_ko"],
            "raHours": center["ra_hours"],
            "decDegrees": center["dec_degrees"],
            "coordinateEpoch": float(center["reference_epoch"].replace("J", "")),
            "centerMemberCount": center["member_count"],
            "lineSegmentCount": item["line_segment_count"],
        })

    atlas_source = read_json(CATALOG / "star_atlas_v1.json")["items"]
    atlas = []
    for item in atlas_source:
        astrometry = item["astrometry"]
        epoch = astrometry.get("epoch") or "J2000.0"
        match = re.search(r"(\d{4}(?:\.\d+)?)", epoch)
        epoch_year = float(match.group(1)) if match else 2000.0
        atlas.append([
            astrometry["ra_deg"], astrometry["dec_deg"], item["photometry"].get("v_mag"), epoch_year,
            astrometry.get("pm_ra_cosdec_mas_per_year"), astrometry.get("pm_dec_mas_per_year"),
        ])
    atlas.sort(key=lambda row: row[2] if row[2] is not None else math.inf)

    hip = {}
    with (RAW / "hipparcos_esa_1997/hip_main.dat").open(encoding="ascii") as handle:
        for line in handle:
            try:
                hip_id = int(line[8:14])
                hip[hip_id] = [float(line[51:63]), float(line[64:76]),
                               float(line[87:95]) if line[87:95].strip() else None,
                               float(line[96:104]) if line[96:104].strip() else None]
            except (ValueError, IndexError):
                continue
    constellation_hip = []
    constellation_index = {}
    segments = []
    with (RAW / "constellation_lines/western_segments.csv").open(encoding="utf-8", newline="") as handle:
        for row in csv.DictReader(handle):
            try:
                a, b = int(row["hip_start"]), int(row["hip_end"])
            except ValueError:
                continue
            if a not in hip or b not in hip:
                continue
            for star_id in (a, b):
                if star_id not in constellation_index:
                    constellation_index[star_id] = len(constellation_hip)
                    constellation_hip.append([*hip[star_id], 1991.25])
            segments.append([constellation_index[a], constellation_index[b], row["abbreviation"]])

    deep_sky, deep_sky_counts = read_openngc()
    result = {
        "solarSystem": solar, "namedStars": named_stars, "constellations": constellations,
        "starAtlas": atlas, "deepSky": {"types": deep_sky_counts, "items": deep_sky},
        "constellationStars": constellation_hip, "constellationSegments": segments,
        "deepSkyCounts": deep_sky_counts,
    }
    OUTPUT.write_text(
        "// Generated from data/processed/astronomy/catalog. Do not edit by hand.\n"
        + "export const catalogData = "
        + json.dumps(result, ensure_ascii=False, separators=(",", ":"))
        + " as const\n",
        encoding="utf-8",
    )
    print(f"Generated {OUTPUT.relative_to(ROOT)}: {len(solar)} solar-system objects, {len(named_stars)} named stars, {len(constellations)} constellations, {len(atlas)} atlas stars, {len(deep_sky)} deep-sky objects, {len(segments)} constellation lines")


if __name__ == "__main__":
    main()
