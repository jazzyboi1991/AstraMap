#!/usr/bin/env python3
"""Build a reproducible IAU-name/component and Gaia astrometry review table."""

import csv
import gzip
import json
import math
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw/astronomy"
CAT = ROOT / "data/processed/astronomy/catalog"
IAU = RAW / "iau_wgsn/star_names_table.csv"
WDS = RAW / "wds/wdsweb_summ2.txt"
HIST = CAT / "iau_historical_component_evidence.csv"
GAIA = CAT / "gaia_dr3_named_star_review.csv"
OUT = CAT / "named_star_component_resolution.csv"
SUMMARY = CAT / "NAMED_STAR_COMPONENT_RESOLUTION.md"
HIP_COMPONENTS = RAW / "hipparcos_esa_1997/h_dm_com.dat.gz"
SIWARHA_ASTROMETRY = RAW / "iau_wgsn/siwarha_relative_astrometry_2024.json"

COMPONENTS = {"A", "B", "C", "D", "E", "F", "G", "Aa", "Ab", "Ac",
              "Ba", "Bb", "Bc", "Ca", "Cb", "Cc", "Aa,Ab", "AB", "BC"}


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def wds_rows():
    result = defaultdict(list)
    with WDS.open(encoding="ascii", errors="replace") as f:
        for line in f:
            if len(line) < 69:
                continue
            wid = line[:10].strip()
            result[wid].append({
                "pair": line[17:22].strip(),
                "discoverer": line[10:17].strip(),
                "mag1": line[58:63].strip(),
                "mag2": line[64:69].strip(),
                "last_year": line[28:32].strip(),
                "notes": line[107:111].strip(),
            })
    return result


def component_intent(bayer_id):
    parts = (bayer_id or "").split()
    if len(parts) >= 3 and parts[-1] in COMPONENTS:
        return parts[-1], "explicit_component_in_current_iau_bayer_id"
    return "", "brightest_visual_component_per_iau_wgsn_default"


def hipparcos_component_rows():
    """Read Hipparcos Double/Multiple COMP rows without treating a system HIP as a member HIP."""
    result = defaultdict(list)
    with gzip.open(HIP_COMPONENTS, "rt", encoding="ascii") as f:
        for line in f:
            cols = line.rstrip("\n").split("|")
            if len(cols) < 36 or cols[10].strip() != "COMP":
                continue
            row = {
                "ccdm": cols[0].strip(), "solution": cols[1].strip(),
                "solution_type": cols[2].strip(), "solution_source": cols[3].strip(),
                "solution_quality": cols[4].strip(), "n_components": cols[7].strip(),
                "component_id": cols[12].strip(), "hip": cols[13].strip(),
                "hp_mag": cols[14].strip(), "ra_deg": cols[20].strip(),
                "dec_deg": cols[21].strip(), "parallax_mas": cols[22].strip(),
                "pm_ra_cosdec_mas_per_year": cols[23].strip(),
                "pm_dec_mas_per_year": cols[24].strip(),
                "ra_error_mas": cols[25].strip(), "dec_error_mas": cols[26].strip(),
                "parameter_status_flags": cols[35].strip(),
            }
            if row["hip"].isdigit():
                result[row["hip"]].append(row)
    return result


def hipparcos_main_component_context():
    """Read distinct Hipparcos catalogue entries that share a CCDM system identifier."""
    path = RAW / "hipparcos_esa_1997/hip_main.dat"
    entries = {}
    by_ccdm = defaultdict(list)
    with path.open(encoding="ascii") as f:
        for line in f:
            hip = line[8:14].strip()
            ccdm = line[327:337].strip()
            if not hip.isdigit():
                continue
            row = {
                "hip": hip, "ccdm": ccdm, "ra_deg": line[51:63].strip(),
                "dec_deg": line[64:76].strip(), "v_mag": line[41:46].strip(),
                "var_flag": line[47].strip(),
                "n_system_entries": line[340:342].strip(),
                "n_components_in_entry": line[343:345].strip(),
                "component_label": line[352:354].strip(),
            }
            entries[hip] = row
            if ccdm:
                by_ccdm[ccdm].append(row)
    for row in entries.values():
        siblings = by_ccdm.get(row["ccdm"], []) if row["ccdm"] else []
        row["same_ccdm_hip_ids"] = ",".join(sorted(r["hip"] for r in siblings))
        row["same_ccdm_entry_count"] = str(len(siblings))
    return entries


def angular_sep_to_j2000(row, ra_deg, dec_deg):
    """Propagate Hipparcos J1991.25 coordinates to J2000; IAU-table epoch is undocumented."""
    try:
        dt = 2000.0 - 1991.25
        dec = float(row["dec_deg"])
        ra = float(row["ra_deg"]) + float(row["pm_ra_cosdec_mas_per_year"]) * dt / (
            3_600_000 * math.cos(math.radians(dec)))
        dec += float(row["pm_dec_mas_per_year"]) * dt / 3_600_000
        dra = (ra - float(ra_deg)) * math.cos(math.radians(float(dec_deg))) * 3600
        ddec = (dec - float(dec_deg)) * 3600
        return math.hypot(dra, ddec)
    except (TypeError, ValueError, ZeroDivisionError):
        return None


def component_record_resolution(rows, requested_component, has_hip, ra_deg, dec_deg):
    """Resolve explicit IAU letters only when Hipparcos has a unique labelled solution."""
    if not requested_component:
        return {"status": "implicit_brightest_rule_no_member_letter_to_match", "record": None}
    groups = defaultdict(list)
    for row in rows:
        groups[(row["ccdm"], row["solution"], row["solution_type"], row["solution_source"])].append(row)
    candidates = []
    for key, group in groups.items():
        labels = {r["component_id"] for r in group}
        if requested_component and requested_component in labels:
            selected = next(r for r in group if r["component_id"] == requested_component)
            candidates.append((key, group, selected))
    match_method = "HIP_and_component_letter"
    separation = None
    if not candidates or not has_hip:
        candidates = []
        # For explicitly named components without a usable HIP match (for example Heka),
        # require a unique component solution within 1 arcsec after proper-motion propagation.
        coordinate_candidates = []
        for key, group in groups.items():
            target = [r for r in group if r["component_id"] == requested_component]
            other = [r for r in group if r["component_id"] != requested_component]
            target_sep = min((angular_sep_to_j2000(r, ra_deg, dec_deg) for r in target), default=None)
            other_sep = min((angular_sep_to_j2000(r, ra_deg, dec_deg) for r in other), default=None)
            if target_sep is not None and target_sep <= 1.0 and (
                    other_sep is None or other_sep - target_sep >= 1.0):
                selected = min(target, key=lambda r: angular_sep_to_j2000(r, ra_deg, dec_deg))
                coordinate_candidates.append((key, group, selected, target_sep))
        if len(coordinate_candidates) == 1:
            _, group, selected, separation = coordinate_candidates[0]
            candidates = [(None, group, selected)]
            match_method = "unique_component_coordinate_within_1_arcsec"
        elif len(coordinate_candidates) > 1:
            return {"status": "multiple_coordinate_component_solutions_review", "record": None}
    if len(candidates) != 1:
        status = ("explicit_member_no_hipparcos_identifier" if not has_hip
                  else "no_matching_component_solution")
        return {"status": status, "record": None}
    _, group, selected = candidates[0]
    quality = selected["solution_quality"]
    return {
        "status": "exact_letter_match_quality_" + (quality or "unknown"),
        "record": {
            "ccdm": selected["ccdm"], "solution": selected["solution"],
            "solution_type": selected["solution_type"],
            "solution_source": selected["solution_source"],
            "solution_quality": quality,
            "component_id": selected["component_id"], "hp_mag": selected["hp_mag"],
            "ra_deg": selected["ra_deg"], "dec_deg": selected["dec_deg"],
            "parallax_mas": selected["parallax_mas"],
            "pm_ra_cosdec_mas_per_year": selected["pm_ra_cosdec_mas_per_year"],
            "pm_dec_mas_per_year": selected["pm_dec_mas_per_year"],
            "ra_error_mas": selected["ra_error_mas"], "dec_error_mas": selected["dec_error_mas"],
            "parameter_status_flags": selected["parameter_status_flags"],
            "match_method": match_method,
            "iau_coordinate_match_separation_arcsec": round(separation, 4) if separation is not None else None,
            "system_component_labels": ",".join(sorted({r["component_id"] for r in group})),
            "epoch": "J1991.25", "coordinate_system": "ICRS",
        },
    }


def brightest_component_candidate(rows, main_context, var_flag):
    """Use Hipparcos component Hp only as a cautious proxy for WGSN's brightest-member rule."""
    ccdm = main_context.get("ccdm", "")
    if not ccdm or var_flag:
        return {"status": "no_brightest_member_measurement_candidate", "record": None}
    groups = defaultdict(list)
    for row in rows:
        if row["ccdm"] == ccdm:
            groups[(row["ccdm"], row["solution"], row["solution_type"], row["solution_source"])].append(row)
    eligible = []
    labels = {"A", "B", "C", "D", "E", "F", "G", "Aa", "Ab", "Ac", "Ba", "Bb", "Bc", "Ca", "Cb", "Cc"}
    for key, group in groups.items():
        mags = sorted((float(r["hp_mag"]), r) for r in group if r["hp_mag"].strip())
        if (key[3] == "C" and key[2] in {"F", "L", "I"}
                and group[0]["solution_quality"] in {"A", "B"}
                and len({r["component_id"] for r in group}) >= 2
                and {r["component_id"] for r in group}.issubset(labels)
                and len(mags) >= 2 and mags[1][0] - mags[0][0] >= 0.5):
            eligible.append((group, mags))
    if len(eligible) != 1:
        return {"status": "no_brightest_member_measurement_candidate", "record": None}
    group, mags = eligible[0]
    selected = mags[0][1]
    record = {
        "ccdm": selected["ccdm"], "solution": selected["solution"],
        "solution_type": selected["solution_type"], "solution_source": selected["solution_source"],
        "solution_quality": selected["solution_quality"],
        "component_id": selected["component_id"], "hp_mag": selected["hp_mag"],
        "hp_magnitude_gap_to_next_component": round(mags[1][0] - mags[0][0], 3),
        "brightness_rule_match_method": "brightest_Hipparcos_Hp_at_J1991.25_proxy; nonvariable_flag_blank; gap_at_least_0.5_mag",
        "ra_deg": selected["ra_deg"], "dec_deg": selected["dec_deg"],
        "parallax_mas": selected["parallax_mas"],
        "pm_ra_cosdec_mas_per_year": selected["pm_ra_cosdec_mas_per_year"],
        "pm_dec_mas_per_year": selected["pm_dec_mas_per_year"],
        "ra_error_mas": selected["ra_error_mas"], "dec_error_mas": selected["dec_error_mas"],
        "parameter_status_flags": selected["parameter_status_flags"],
        "system_component_labels": ",".join(sorted({r["component_id"] for r in group})),
        "epoch": "J1991.25", "coordinate_system": "ICRS",
    }
    return {"status": "brightest_component_candidate_quality_" + selected["solution_quality"], "record": record}


def main():
    current = read_csv(IAU)
    hist = {r["iau_name"].casefold(): r for r in read_csv(HIST)}
    gaia_by_name = {r["iau_name"].casefold(): r for r in read_csv(GAIA)}
    wds = wds_rows()
    hip_components = hipparcos_component_rows()
    hip_main_context = hipparcos_main_component_context()
    siwarha_relative = json.loads(SIWARHA_ASTROMETRY.read_text(encoding="utf-8"))
    fields = [
        "iau_name", "designation", "hip", "bayer_id", "intended_component",
        "component_intent_basis", "historical_component", "historical_component_status",
        "historical_wds_id", "wds_pair_rows", "wds_magnitudes_first_second",
        "wds_last_observation_years", "gaia_dr3_source_id", "gaia_measurement_review",
        "gaia_component_identity", "position_source_recommended", "resolution_note",
        "hipparcos_component_solution_status", "hipparcos_component_solution",
        "hipparcos_main_component_context",
        "component_relative_astrometry",
    ]
    out = []
    for star in current:
        name = star["proper names"]
        old = hist.get(name.casefold(), {})
        gaia = gaia_by_name.get(name.casefold(), {})
        member, basis = component_intent(star.get("Bayer ID", ""))
        wid = old.get("historical_wds", "")
        pairs = wds.get(wid, [])
        pair_names = sorted({r["pair"] or "AB (simple pair; component letters implicit)" for r in pairs})
        mags = sorted({f'{r["pair"] or "AB"}:{r["mag1"] or "?"}/{r["mag2"] or "?"}' for r in pairs})
        years = sorted({r["last_year"] for r in pairs if r["last_year"].isdigit()})
        review = gaia.get("gaia_measurement_review", "")
        hip_component = component_record_resolution(
            hip_components.get(str(star.get("HIP", "").strip()), []), member,
            bool(star.get("HIP", "").strip()), star.get("RA"), star.get("DEC"))
        if not hip_component["record"] and member:
            hip_component = component_record_resolution(
                [r for group_rows in hip_components.values() for r in group_rows], member,
                bool(star.get("HIP", "").strip()), star.get("RA"), star.get("DEC"))
        main_context = hip_main_context.get(str(star.get("HIP", "").strip()), {})
        main_component_context = ""
        relative_astrometry = ""
        if (not hip_component["record"] and member and star.get("HIP", "").strip() and main_context
                and main_context["n_components_in_entry"] == "1"
                and main_context["same_ccdm_entry_count"].isdigit()
                and int(main_context["same_ccdm_entry_count"]) > 1):
            hip_component = {"status": "exact_iau_component_to_distinct_hipparcos_entry", "record": None}
            main_component_context = json.dumps(main_context, ensure_ascii=False, separators=(",", ":"))
        if name.casefold() == "siwarha":
            hip_component = {"status": "relative_astrometry_candidate_companion", "record": None}
            relative_astrometry = json.dumps(siwarha_relative, ensure_ascii=False, separators=(",", ":"))
        if not member and star.get("HIP", "").strip() and not hip_component["record"]:
            brightest = brightest_component_candidate(
                hip_components.get(str(star.get("HIP", "").strip()), []), main_context,
                main_context.get("var_flag", ""))
            if brightest["record"]:
                hip_component = brightest
        use_gaia = review == "quality_screen_candidate_component_unverified"
        if use_gaia:
            recommendation = "Gaia_DR3_quality_screen_pass"
            note = "Gaia DR3 is a positional candidate matched to HIP; named subcomponent is not established."
        elif star.get("HIP") and gaia:
            recommendation = "Hipparcos_fallback"
            note = "Gaia quality screen did not pass; retain Hipparcos astrometry."
        elif star.get("HIP"):
            recommendation = "Hipparcos_fallback"
            note = "No usable Gaia DR3 best-neighbour measurement was obtained."
        else:
            recommendation = "manual_or_non_HIP_resolution"
            note = "No HIP identifier in current IAU name table."
        if wid and not pairs:
            note += " Historical WDS identifier is absent from the downloaded current summary."
        out.append({
            "iau_name": name,
            "designation": star.get("Designation", ""),
            "hip": star.get("HIP", ""),
            "bayer_id": star.get("Bayer ID", ""),
            "intended_component": member,
            "component_intent_basis": basis,
            "historical_component": old.get("historical_component", ""),
            "historical_component_status": old.get("name_component_status", "not_in_historical_snapshot"),
            "historical_wds_id": wid,
            "wds_pair_rows": "; ".join(pair_names),
            "wds_magnitudes_first_second": "; ".join(mags),
            "wds_last_observation_years": "; ".join(years),
            "gaia_dr3_source_id": gaia.get("gaia_dr3_source_id", ""),
            "gaia_measurement_review": review,
            "gaia_component_identity": "unverified" if gaia.get("gaia_dr3_source_id") else "not_available",
            "position_source_recommended": recommendation,
            "resolution_note": note,
            "hipparcos_component_solution_status": hip_component["status"],
            "hipparcos_component_solution": json.dumps(hip_component["record"], ensure_ascii=False, separators=(",", ":")) if hip_component["record"] else "",
            "hipparcos_main_component_context": main_component_context,
            "component_relative_astrometry": relative_astrometry,
        })
    if len(out) != 675 or len({r["iau_name"].casefold() for r in out}) != len(out):
        raise ValueError(f"Expected 675 unique IAU names, found {len(out)}")
    with OUT.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(out)

    counts = Counter(r["position_source_recommended"] for r in out)
    intent = Counter(r["component_intent_basis"] for r in out)
    wds_count = sum(bool(r["wds_pair_rows"]) for r in out)
    historical = Counter(r["historical_component_status"] for r in out)
    SUMMARY.write_text(
        "# IAU 이름 구성원·Gaia 대응 검토\n\n"
        "현행 IAU WGSN 이름표 675개를 기준으로 IAU 표기, 과거 구성원 근거, 현재 USNO WDS 요약표, "
        "Gaia DR3 품질 검토 결과를 이름 단위로 결합한 재생성 자료다. 세부 행은 "
        "`named_star_component_resolution.csv`에 있다.\n\n"
        "## 판정 결과\n\n"
        f"- 대상: {len(out)}개 이름, HIP 식별자 보유 {sum(bool(r['hip']) for r in out)}개\n"
        f"- 현행 IAU Bayer ID에 구성원 글자가 명시된 이름: {intent['explicit_component_in_current_iau_bayer_id']}개\n"
        f"- 명시가 없어 IAU WGSN 기본 규칙(시각적으로 가장 밝은 구성원)을 적용한 이름: {intent['brightest_visual_component_per_iau_wgsn_default']}개\n"
        f"- 과거 WDS 식별자로 현재 WDS 자료에서 쌍 행을 찾은 이름: {wds_count}개\n"
        f"- 위치 계산용 Gaia DR3 품질 선별 통과 이름 행: {counts['Gaia_DR3_quality_screen_pass']}개\n"
        f"- Hipparcos 대체 권고: {counts['Hipparcos_fallback']}개\n"
        f"- HIP 없는 수동/비-HIP 연결 대상: {counts['manual_or_non_HIP_resolution']}개\n\n"
        f"- 현행 IAU 구성원 문자가 Hipparcos 개별 구성요소 해와 고유하게 대응: {sum(r['hipparcos_component_solution_status'].startswith('exact_letter_match_quality_') for r in out)}개\n"
        f"- IAU 구성원 HIP와 분리된 Hipparcos 목록 항목이 고유하게 대응: {sum(r['hipparcos_component_solution_status'] == 'exact_iau_component_to_distinct_hipparcos_entry' for r in out)}개\n"
        f"- 최신 문헌에서 상대 위치가 수록된 명시 구성원: {sum(bool(r['component_relative_astrometry']) for r in out)}개\n"
        f"- Hipparcos 품질 A/B 구성원 해: {sum(r['hipparcos_component_solution_status'] in ('exact_letter_match_quality_A', 'exact_letter_match_quality_B') for r in out)}개\n"
        f"- WGSN의 밝은 구성원 규칙을 Hipparcos Hp 등급으로 보강한 위치 후보: {sum(r['hipparcos_component_solution_status'].startswith('brightest_component_candidate_quality_') for r in out)}개\n"
        f"- 좌표 근접성으로 구성원 표기를 보강한 해: {sum('unique_component_coordinate_within_1_arcsec' in r['hipparcos_component_solution'] for r in out)}개\n"
        f"- Hipparcos 절대 구성요소 위치 대신 상대 위치만 있는 명시 구성원: {sum(r['component_intent_basis'] == 'explicit_component_in_current_iau_bayer_id' and not r['hipparcos_component_solution'] and not r['hipparcos_main_component_context'] for r in out)}개\n"
        f"- 밝기 차·해 품질·변광 표기 기준으로 세부 위치 후보를 부여하지 않은 기본 규칙 이름: {sum(r['hipparcos_component_solution_status'] == 'implicit_brightest_rule_no_member_letter_to_match' for r in out)}개\n"
        f"- 명시 구성원은 있으나 해당 측정 해를 찾지 못한 이름: {sum(r['hipparcos_component_solution_status'] in ('explicit_member_no_hipparcos_identifier', 'no_matching_component_solution', 'multiple_matching_solutions_review') for r in out)}개\n\n"
        "## 사용 기준과 한계\n\n"
        "현행 IAU 표의 Bayer ID에 구성원 글자가 있으면 이를 의도한 대상으로 보존한다. 글자가 없으면 "
        "IAU WGSN Bulletin No. 2의 규칙에 따라 시각적으로 가장 밝은 구성원을 기본 대상으로 기록한다. "
        "과거 표의 구성원 표기와 현재 표기는 별도 근거로 남긴다. WDS 쌍 행과 등급은 다중계의 존재 및 "
        "구성 파악에 쓰며, WDS 등급은 관측치에 따라 달라질 수 있어 단독으로 현재 IAU 이름 구성원을 "
        "확정하는 데 사용하지 않는다.\n\n"
        "Hipparcos Double/Multiple COMP 자료(`h_dm_com.dat`)에서 현행 IAU Bayer ID의 명시 구성원 글자를 "
        "HIP 번호와 대조하고, HIP가 없는 Heka는 Hipparcos 좌표를 J2000으로 전파해 IAU 표 좌표와 비교한 "
        "1 arcsec 이내의 유일 대응으로 확인했다. IAU CSV의 좌표 epoch가 공개되지 않아 J2000은 가정이며, "
        "0.013 arcsec 차이는 확정된 교차식별자가 아니라 보강 근거로 취급한다. Qigong은 IAU HIP 식별자가 "
        "CCDM 계 안의 분리된 Hipparcos 항목과 일치함을 확인했다. "
        "구성원별 좌표 해 또는 독립 항목이 식별된 경우 그 자료를 별도 필드에 보존한다. 구성원 글자가 없는 항목은 "
        "품질 A/B, 비어 있는 Hipparcos 변광 플래그, 구성요소 간 Hp 차이 0.5 mag 이상을 모두 만족한 30개만 "
        "가장 밝은 구성요소 후보 좌표를 제공한다. 이는 J1991.25 관측 광도에 근거한 후보이며 현재 밝기를 보장하지 않는다. "
        "품질 A는 양호, B는 보통, C는 낮음, D는 불확실이므로 A/B만 안정 후보로 세며, 원래 Gaia/Hipparcos 주 좌표를 "
        "임의로 덮어쓰지 않는다. 암시적 구성원(시각적으로 가장 밝은 별)이나 HIP 연결이 모호한 경우에는 "
        "세부 구성원 좌표를 제공하지 않고 계/목록 위치를 사용한다. Siwarha는 2026년 논문이 보고한 Betelgeuse A 기준 "
        "상대 위치를 별도 필드로 제공하며, 중력적으로 결합한 동반성인지는 후속 관측 전까지 미확정이다. "
        "이 범위 제한은 이름별 상태로 기록한다.\n\n"
        "Gaia DR3는 공식 Hipparcos2 best-neighbour 교차대응에서 얻은 후보 중 해 유형 31/95, RUWE ≤ 1.4, "
        "`duplicated_source=false`인 157개 HIP에 권고한다. 이는 천체의 현재 방향 계산에 쓸 측정 후보이지 "
        "IAU가 의도한 하위 구성원과 Gaia source_id 사이의 확정 대응이 아니다. 나머지 별은 Hipparcos로 "
        "대체하고, 앱 결과에는 측정원과 구성원 불확실성을 표시한다. Gaia 기준시각은 J2016.0 (TCB), "
        "Hipparcos 기준시각은 J1991.25다.\n\n"
        "역사적 구성원 근거 분포: " + ", ".join(f"`{k}` {v}" for k, v in sorted(historical.items())) + ".\n\n"
        "## 출처\n\n"
        "- IAU WGSN 현행 항성 이름표: `data/raw/astronomy/iau_wgsn/star_names_table.csv`\n"
        "- IAU WGSN Bulletin No. 2: https://www.iau.org/static/science/scientific_bodies/working_groups/280/WGSN_bulletin2.pdf\n"
        "- USNO WDS 현재 요약 및 열 정의: `data/raw/astronomy/wds/wdsweb_summ2.txt`, `wdsweb_format.txt`\n"
        "- Gaia DR3 측정 및 HIP 대응 검토: `gaia_dr3_named_star_review.csv`\n"
        "- Hipparcos Double/Multiple 구성요소 해 및 품질 정의: `data/raw/astronomy/hipparcos_esa_1997/h_dm_com.dat.gz`, `ReadMe`\n"
        "- Siwarha 상대천체측정 원문값·문헌 정보: `data/raw/astronomy/iau_wgsn/siwarha_relative_astrometry_2024.json`\n"
        "- 과거 IAU 구성원 대조: `iau_historical_component_evidence.csv`\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT} ({len(out)} names); summary: {dict(counts)}; current WDS rows matched: {wds_count}")


if __name__ == "__main__":
    main()
