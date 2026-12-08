#!/usr/bin/env python3
"""Build compact named-star profiles and a practical all-sky star atlas."""

import csv
import gzip
import json
import math
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw/astronomy"
CAT = ROOT / "data/processed/astronomy/catalog"
HIP_FILE = RAW / "hipparcos_esa_1997/hip_main.dat"
IAU_FILE = RAW / "iau_wgsn/star_names_table.csv"
NAMED_FILE = CAT / "named_star_catalog_provisional.json"
GAIA_FILE = CAT / "gaia_dr3_named_star_review.csv"
RESOLUTION_FILE = CAT / "named_star_component_resolution.csv"
CONST_FILE = RAW / "korean_constellation_names/constellation_names_ko.csv"
OUTPUT = CAT / "star_encyclopedia_v1.json"
ATLAS = CAT / "star_atlas_v1.json"
ENCYCLOPEDIA_GZIP = CAT / "star_encyclopedia_v1.json.gz"
ATLAS_GZIP = CAT / "star_atlas_v1.json.gz"

IAU_SOURCE = "https://exopla.net/star-names/modern-iau-star-names/"
HIP_SOURCE = "https://vizier.cfa.harvard.edu/vizier/ftp/cats/i/239/ReadMe"
GAIA_SOURCE = "https://gea.esac.esa.int/archive/documentation/GDR3/"
SIMBAD_SOURCE = "https://simbad.cds.unistra.fr/"


def number(text):
    try:
        value = float(text.strip())
        return value if math.isfinite(value) else None
    except (AttributeError, ValueError):
        return None


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def norm_id(text):
    return " ".join((text or "").casefold().split())


def hip_rows():
    rows = {}
    with HIP_FILE.open(encoding="ascii") as f:
        for line in f:
            try:
                hip = int(line[8:14])
            except ValueError:
                continue
            rows[hip] = {
                "ra_deg": number(line[51:63]),
                "dec_deg": number(line[64:76]),
                "v_mag": number(line[41:46]),
                "parallax_mas": number(line[79:86]),
                "parallax_error_mas": number(line[119:125]),
                "pm_ra_cosdec_mas_per_year": number(line[87:95]),
                "pm_dec_mas_per_year": number(line[96:104]),
                "b_minus_v_mag": number(line[246:251]),
                "v_minus_i_mag": number(line[260:264]),
                "spectral_type": line[435:447].strip() or None,
                "combined_photometry": line[272:273] == "*",
                "n_components": int(line[343:345]) if line[343:345].strip().isdigit() else None,
                "component_label": line[352:354].strip() or None,
                "epoch": "J1991.25",
                "coordinate_system": "ICRS",
            }
    return rows


def usable_distance(parallax, error):
    if parallax is None or error is None or parallax <= 0 or error <= 0:
        return None
    if parallax / error < 5:
        return None
    return round(1000.0 / parallax, 3)


def main():
    hip = hip_rows()
    names = read_csv(IAU_FILE)
    named_catalog = json.loads(NAMED_FILE.read_text(encoding="utf-8"))
    named_by_key = {x["iau_name"].casefold(): x for x in named_catalog["items"]}
    constellation_names = {x["abbreviation"]: x["korean_name"] for x in read_csv(CONST_FILE)}
    gaia_by_name = {x["iau_name"].casefold(): x for x in read_csv(GAIA_FILE)}
    resolution_by_name = {x["iau_name"].casefold(): x for x in read_csv(RESOLUTION_FILE)}
    simbad_by_identifier = {norm_id(x["id"]): x for x in read_csv(
        RAW / "iau_wgsn/iau_missing_star_resolutions_simbad_20261207.csv")}
    gaia_by_hip = {}
    ambiguous_gaia_hips = set()
    for row in read_csv(GAIA_FILE):
        if row.get("gaia_measurement_review") != "quality_screen_candidate_component_unverified":
            continue
        if not row.get("hip") or not row.get("gaia_dr3_source_id"):
            continue
        hip_id = int(row["hip"])
        prior = gaia_by_hip.get(hip_id)
        if prior and prior["gaia_dr3_source_id"] != row["gaia_dr3_source_id"]:
            ambiguous_gaia_hips.add(hip_id)
        else:
            gaia_by_hip[hip_id] = row
    for hip_id in ambiguous_gaia_hips:
        gaia_by_hip.pop(hip_id, None)
    manual_details = json.loads((CAT / "encyclopedia_details_v1.json").read_text(encoding="utf-8"))
    manual_star_text = {x["id"].removeprefix("iau:").casefold(): x["description_ko"]
                        for x in manual_details["stars"]}

    names_by_hip = defaultdict(list)
    for row in names:
        if row["HIP"].strip().isdigit():
            names_by_hip[int(row["HIP"])].append(row["proper names"].strip())

    atlas_items = []
    bright_hips = set()
    for hip_id, source in hip.items():
        magnitude = source["v_mag"]
        if (magnitude is None or magnitude > 6.5 or source["ra_deg"] is None
                or source["dec_deg"] is None):
            continue
        bright_hips.add(hip_id)
        gaia = gaia_by_hip.get(hip_id)
        if gaia:
            astrometry = {
                "ra_deg": number(gaia.get("ra")), "dec_deg": number(gaia.get("dec")),
                "parallax_mas": number(gaia.get("parallax")),
                "parallax_error_mas": number(gaia.get("parallax_error")),
                "pm_ra_cosdec_mas_per_year": number(gaia.get("pmra")),
                "pm_dec_mas_per_year": number(gaia.get("pmdec")),
                "radial_velocity_km_per_s": number(gaia.get("radial_velocity")),
                "epoch": "J2016.0 (TCB)", "coordinate_system": "ICRS",
                "source": "Gaia DR3; ESA Hipparcos2 best-neighbour candidate",
                "gaia_dr3_source_id": gaia.get("gaia_dr3_source_id"),
            }
            photometry = {"v_mag": magnitude, "b_minus_v_mag": source["b_minus_v_mag"],
                          "v_minus_i_mag": source["v_minus_i_mag"],
                          "combined_hipparcos_photometry": source["combined_photometry"],
                          "gaia_g_mag": number(gaia.get("phot_g_mean_mag")),
                          "gaia_bp_mag": number(gaia.get("phot_bp_mean_mag")),
                          "gaia_rp_mag": number(gaia.get("phot_rp_mean_mag"))}
        else:
            astrometry = {k: source[k] for k in (
                "ra_deg", "dec_deg", "parallax_mas", "parallax_error_mas",
                "pm_ra_cosdec_mas_per_year", "pm_dec_mas_per_year", "epoch", "coordinate_system")}
            photometry = {k: source[k] for k in ("v_mag", "b_minus_v_mag", "v_minus_i_mag", "combined_photometry")}
        atlas_items.append({
            "id": f"hip:{hip_id}", "hip": hip_id,
            "iau_names": sorted(names_by_hip.get(hip_id, [])),
            "astrometry": astrometry,
            "photometry": photometry,
            "spectral_type": source["spectral_type"],
            "hipparcos_component_label": source["component_label"],
            "component_identity": "catalog_entry_or_unresolved_system; not a verified IAU subcomponent",
            "source": astrometry.get("source", "Hipparcos Main Catalogue H5-H12,H37,H40,H62,H76"),
        })

    named_items = []
    for source in names:
        name = source["proper names"].strip()
        item = named_by_key[name.casefold()]
        hip_id = item["hip"]
        old = hip.get(hip_id) if hip_id is not None else None
        gaia = gaia_by_name.get(name.casefold(), {})
        decision = resolution_by_name.get(name.casefold(), {})
        use_gaia = decision.get("position_source_recommended") == "Gaia_DR3_quality_screen_pass"
        constellation_abbr = source.get("Constellation", "").strip()
        constellation_ko = constellation_names.get(constellation_abbr)
        v_mag = old["v_mag"] if old and old["v_mag"] is not None else number(source.get("mag"))
        simbad = simbad_by_identifier.get(norm_id(source.get("Designation", "")))
        if v_mag is None and simbad:
            v_mag = number(simbad.get("v_mag_simbad"))
        spectral = old["spectral_type"] if old else None
        if spectral is None and simbad:
            spectral = simbad.get("sp_type") or None

        if use_gaia:
            ra, dec = number(gaia.get("ra")), number(gaia.get("dec"))
            parallax = number(gaia.get("parallax"))
            parallax_error = number(gaia.get("parallax_error"))
            pmra, pmdec = number(gaia.get("pmra")), number(gaia.get("pmdec"))
            astrometry_source = "Gaia DR3; ESA Hipparcos2 best-neighbour candidate"
            epoch, coordinate_system = "J2016.0 (TCB)", "ICRS"
            radial_velocity = number(gaia.get("radial_velocity"))
            gaia_photometry = {k: number(gaia.get(k)) for k in (
                "phot_g_mean_mag", "phot_bp_mean_mag", "phot_rp_mean_mag")}
            gaia_id = gaia.get("gaia_dr3_source_id")
        elif old:
            ra = old["ra_deg"] if old["ra_deg"] is not None else number(source.get("RA"))
            dec = old["dec_deg"] if old["dec_deg"] is not None else number(source.get("DEC"))
            parallax, parallax_error = old["parallax_mas"], old["parallax_error_mas"]
            pmra, pmdec = old["pm_ra_cosdec_mas_per_year"], old["pm_dec_mas_per_year"]
            astrometry_source = ("Hipparcos Main Catalogue" if old["ra_deg"] is not None and old["dec_deg"] is not None
                                 else "IAU name table coordinates; Hipparcos position absent")
            epoch, coordinate_system = (("J1991.25", "ICRS") if old["ra_deg"] is not None and old["dec_deg"] is not None
                                        else ("epoch not specified in source table", "as published"))
            radial_velocity, gaia_id, gaia_photometry = None, None, None
        else:
            if simbad:
                ra, dec = number(simbad.get("ra")), number(simbad.get("dec"))
                parallax, parallax_error = number(simbad.get("plx_value")), number(simbad.get("plx_err"))
                pmra, pmdec = number(simbad.get("pmra")), number(simbad.get("pmdec"))
                gaia_source_bibcode = simbad.get("plx_bibcode") or simbad.get("coo_bibcode") or ""
                epoch = "J2016.0" if gaia_source_bibcode == "2020yCat.1350....0G" else "source epoch not specified"
                coordinate_system = "ICRS"
                astrometry_source = f"SIMBAD exact identifier match; astrometry bibcode {gaia_source_bibcode}"
            else:
                ra, dec = number(source.get("RA")), number(source.get("DEC"))
                parallax = parallax_error = pmra = pmdec = None
                epoch, coordinate_system = "epoch not specified in source table", "as published"
                astrometry_source = "IAU WGSN name table"
            radial_velocity = None
            gaia_id, gaia_photometry = None, None

        distance = usable_distance(parallax, parallax_error)
        designation = source.get("Bayer ID", "").strip() or source.get("Designation", "").strip() or None
        if name.casefold() in manual_star_text:
            description = manual_star_text[name.casefold()]
        else:
            place = f"{constellation_ko}" if constellation_ko else ""
            magnitude_text = f"Johnson V 겉보기등급은 {v_mag:.2f}입니다." if v_mag is not None else "겉보기등급 자료는 없습니다."
            spectral_text = f"분광형은 {spectral}로 기록되어 있습니다." if spectral else "분광형은 확인되지 않았습니다."
            where = f"{place}에 있는 " if place else ""
            description = f"{name}은(는) IAU 항성명 목록에 등록된 {where}항성입니다. {magnitude_text} {spectral_text}"

        astrometry = {"ra_deg": ra, "dec_deg": dec, "coordinate_system": coordinate_system,
                      "reference_epoch": epoch, "parallax_mas": parallax,
                      "parallax_error_mas": parallax_error,
                      "pm_ra_cosdec_mas_per_year": pmra, "pm_dec_mas_per_year": pmdec,
                      "radial_velocity_km_per_s": radial_velocity,
                      "source": astrometry_source, "gaia_dr3_source_id": gaia_id}
        photometry = {"johnson_v_mag": v_mag,
                      "b_minus_v_mag": old["b_minus_v_mag"] if old else None,
                      "v_minus_i_mag": old["v_minus_i_mag"] if old else None,
                      "gaia_dr3": gaia_photometry,
                      "combined_hipparcos_photometry": old["combined_photometry"] if old else None}
        named_items.append({
            "id": item["id"], "name_iau": name,
            "name_ko": item["korean_name"], "display_name": item["display_name"],
            "name_origin": source.get("Origin") or None, "name_language": source.get("Language") or None,
            "iau_designation": source.get("Designation") or None,
            "bayer_or_catalog_designation": designation,
            "hip": hip_id, "constellation": {"abbreviation": constellation_abbr or None,
                                                  "name_ko": constellation_ko},
            "icon_path": "../assets/icons/star.svg",
            "description_ko": description,
            "astrometry": astrometry,
            "photometry": photometry,
            "spectral_type": spectral,
            "distance_pc": distance,
            "distance_method": "1000/parallax_mas; positive parallax S/N >= 5; no extinction correction" if distance else None,
            "distance_status": "derived" if distance is not None else "not_derived_missing_nonpositive_or_low_snr_parallax",
            "intended_component": decision.get("intended_component") or None,
            "component_intent_basis": decision.get("component_intent_basis"),
            "component_identity": decision.get("hipparcos_component_solution_status", "not_assessed"),
            "hipparcos_component_solution": (json.loads(decision["hipparcos_component_solution"])
                                              if decision.get("hipparcos_component_solution") else None),
            "hipparcos_main_component_context": (json.loads(decision["hipparcos_main_component_context"])
                                                 if decision.get("hipparcos_main_component_context") else None),
            "component_relative_astrometry": (json.loads(decision["component_relative_astrometry"])
                                               if decision.get("component_relative_astrometry") else None),
            "component_scope_note_ko": (
                "Hipparcos 다중성 자료에서 이름표의 구성원 문자와 일치하는 좌표 해를 확인했습니다. "
                "해 품질 등급과 기준시각을 함께 확인하세요."
                if decision.get("hipparcos_component_solution_status", "").startswith("exact_letter_match_quality_")
                else ("Hipparcos 구성요소 해의 당시 Hp 등급은 이 구성요소를 WGSN의 가장 밝은 구성원 기본 규칙과 일치시킵니다. 해당 위치는 J1991.25 해이며, 밝기 차·변광 표기·해 품질을 확인하세요."
                      if decision.get("hipparcos_component_solution_status", "").startswith("brightest_component_candidate_quality_")
                      else ("IAU 이름표의 HIP 번호가 해당 CCDM 계에서 분리 수록된 Hipparcos 항목과 일치합니다. 목록 좌표를 해당 구성원 항목의 위치로 사용합니다."
                            if decision.get("hipparcos_component_solution_status") == "exact_iau_component_to_distinct_hipparcos_entry"
                            else ("Betelgeuse A에 대한 2024-12-06 상대 위치 측정이 있습니다. 이는 α Ori B 후보의 관측 위치이며, 중력적으로 결합한 동반성임은 후속 관측 전까지 미확정입니다."
                                  if decision.get("hipparcos_component_solution_status") == "relative_astrometry_candidate_companion"
                                  else ("이 이름은 IAU 표에서 구성원 문자를 지정하지 않았습니다. WGSN의 기본 규칙에 따라 시각적으로 가장 밝은 구성원을 의도 대상으로 보되, 위치는 계/목록 좌표로 표시합니다."
                                        if decision.get("component_intent_basis") == "brightest_visual_component_per_iau_wgsn_default"
                                        else "구성원 문자는 명시되어 있으나 일치하는 Hipparcos 구성원 좌표 해를 확보하지 못했습니다. 위치는 계/목록 좌표로 표시하고 세부 구성원 위치로 단정하지 않습니다."))))
            ),
            "observation_note_ko": "도심에서의 육안 관측 여부는 이 고정 자료만으로 판정하지 않습니다. 위치·시각·대기·주변 밝기를 함께 고려해야 합니다.",
            "sources": {"name": IAU_SOURCE, "astrometry": GAIA_SOURCE if use_gaia else HIP_SOURCE,
                        "photometry": (HIP_SOURCE if old and old["v_mag"] is not None else
                                       SIMBAD_SOURCE if simbad and number(simbad.get("v_mag_simbad")) is not None else IAU_SOURCE),
                        "astrometry_bibcode": (simbad.get("coo_bibcode") if simbad and not old else None),
                        "proper_motion_bibcode": (simbad.get("pm_bibcode") if simbad and not old else None),
                        "parallax_bibcode": (simbad.get("plx_bibcode") if simbad and not old else None),
                        "visual_magnitude_bibcode": (simbad.get("v_mag_bibcode") if simbad and number(simbad.get("v_mag_simbad")) is not None else None)},
        })

        if hip_id is None or hip_id not in bright_hips:
            atlas_items.append({
                "id": item["id"], "iau_names": [name], "hip": hip_id,
                "astrometry": {"ra_deg": ra, "dec_deg": dec, "coordinate_system": coordinate_system,
                               "reference_epoch": epoch, "pm_ra_cosdec_mas_per_year": pmra,
                           "pm_dec_mas_per_year": pmdec, "parallax_mas": parallax,
                           "parallax_error_mas": parallax_error,
                           "source": astrometry_source},
                "photometry": {"v_mag": v_mag, "b_minus_v_mag": photometry["b_minus_v_mag"]},
                "spectral_type": spectral,
                "component_identity": "unverified_measurement_component",
                "source": "IAU named-star extension to Hipparcos V<=6.5 atlas",
            })

    catalog = {
        "schema_version": 1,
        "generated_from": {"iau_name_table": "data/raw/astronomy/iau_wgsn/star_names_table.csv",
                           "hipparcos_main": "data/raw/astronomy/hipparcos_esa_1997/hip_main.dat",
                           "hipparcos_multiple_component_solutions": "data/raw/astronomy/hipparcos_esa_1997/h_dm_com.dat.gz",
                           "named_component_resolution": "data/processed/astronomy/catalog/named_star_component_resolution.csv",
                           "siwarha_relative_astrometry": "data/raw/astronomy/iau_wgsn/siwarha_relative_astrometry_2024.json",
                           "gaia_quality_review": "data/processed/astronomy/catalog/gaia_dr3_named_star_review.csv"},
        "items_count": len(named_items),
        "property_policy": "Only catalogued measurements are included; derived distance is withheld unless parallax S/N >= 5. No unverified mass/radius/temperature estimates are invented.",
        "component_policy": "Explicit IAU component letters are joined to a unique Hipparcos Double/Multiple solution or distinct Hipparcos entry when available; Siwarha also carries a one-epoch relative candidate position. For implicit WGSN brightest-component targets, only high-quality, clearly separated, non-variable-flagged Hipparcos photometry yields a historical brightest-member position candidate; other entries expose system/catalogue-level positions without claiming subcomponent astrometry.",
        "distribution_status": "development snapshot; source rights review is required before redistribution",
        "items": named_items,
    }
    atlas = {
        "schema_version": 1,
        "inclusion_definition": "Hipparcos Main Catalogue stars with Johnson V<=6.5 and valid coordinates, plus IAU named stars outside that subset.",
        "magnitude_limit_v": 6.5,
        "magnitude_limit_note": "Nominal naked-eye candidate limit under good dark-sky conditions; not a visibility promise, especially in urban conditions.",
        "counts": {"hipparcos_v_le_6_5": len(bright_hips),
                   "additional_iau_named_stars": len(atlas_items) - len(bright_hips),
                   "total_points": len(atlas_items),
                   "additional_iau_named_hips": 84,
                   "additional_iau_named_without_hip": 74,
                   "hipparcos_v_le_6_5_without_coordinates": 4,
                   "unnamed_entries_without_coordinates_excluded": 3},
        "reference_frame": "Each HIP entry retains its astrometric reference epoch; do not render all coordinates as J2000.",
        "distribution_status": "development snapshot; source rights review is required before redistribution",
        "items": atlas_items,
    }
    if len(named_items) != 675 or len(bright_hips) != 8870 or len(atlas_items) != 9028:
        raise ValueError(f"Unexpected counts: named={len(named_items)}, bright={len(bright_hips)}, atlas={len(atlas_items)}")
    encyclopedia_bytes = (json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
    atlas_bytes = (json.dumps(atlas, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
    OUTPUT.write_bytes(encyclopedia_bytes)
    ATLAS.write_bytes(atlas_bytes)
    with ENCYCLOPEDIA_GZIP.open("wb") as raw:
        with gzip.GzipFile(fileobj=raw, mode="wb", mtime=0, filename="") as zipped:
            zipped.write(encyclopedia_bytes)
    with ATLAS_GZIP.open("wb") as raw:
        with gzip.GzipFile(fileobj=raw, mode="wb", mtime=0, filename="") as zipped:
            zipped.write(atlas_bytes)
    print(f"Wrote {len(named_items)} star profiles and {len(atlas_items)} atlas points ({len(bright_hips)} Hipparcos V<=6.5); gzip outputs included")


if __name__ == "__main__":
    main()
