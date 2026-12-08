#!/usr/bin/env python3
"""Create original category symbols and source-attributed constellation diagrams."""

import csv
import json
import math
from collections import defaultdict
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw/astronomy"
OUT = ROOT / "data/processed/astronomy/assets"
ICON_DIR = OUT / "icons"
CONST_DIR = OUT / "constellations"

ICONS = {
    "star": '<path d="M32 4 39 23 59 24 44 37 49 57 32 45 15 57 20 37 5 24 25 23z" fill="currentColor"/>',
    "sun": '<circle cx="32" cy="32" r="12"/><path d="M32 3v9m0 40v9M3 32h9m40 0h9M11.5 11.5l6.4 6.4m28.2 28.2 6.4 6.4m0-41-6.4 6.4m-28.2 28.2-6.4 6.4"/>',
    "moon": '<path d="M45 8a23 23 0 1 0 11 42A25 25 0 0 1 45 8z"/>',
    "planet": '<circle cx="32" cy="32" r="14"/><ellipse cx="32" cy="32" rx="28" ry="9" transform="rotate(-24 32 32)"/>',
    "double_star": '<circle cx="23" cy="32" r="10"/><circle cx="43" cy="32" r="7"/><path d="M31 32h5"/>',
    "open_cluster": '<g fill="currentColor" stroke="none"><circle cx="32" cy="9" r="2.7"/><circle cx="15" cy="18" r="2.7"/><circle cx="48" cy="18" r="2.7"/><circle cx="8" cy="37" r="2.7"/><circle cx="25" cy="31" r="2.7"/><circle cx="43" cy="35" r="2.7"/><circle cx="19" cy="52" r="2.7"/><circle cx="54" cy="51" r="2.7"/><circle cx="34" cy="56" r="2.7"/></g>',
    "globular_cluster": '<circle cx="32" cy="32" r="23"/><g fill="currentColor" stroke="none"><circle cx="32" cy="13" r="2"/><circle cx="19" cy="19" r="2"/><circle cx="45" cy="20" r="2"/><circle cx="13" cy="32" r="2"/><circle cx="25" cy="26" r="2"/><circle cx="38" cy="28" r="2"/><circle cx="51" cy="34" r="2"/><circle cx="19" cy="44" r="2"/><circle cx="32" cy="39" r="2"/><circle cx="43" cy="47" r="2"/><circle cx="31" cy="53" r="2"/></g>',
    "galaxy": '<path d="M51 16c-8-9-25-8-34 2-11 12-7 30 6 38 12 8 29 5 36-7 8-13 0-28-12-31-9-2-17 4-18 12-1 6 4 12 10 12 4 0 7-3 7-6"/><circle cx="32" cy="32" r="3" fill="currentColor"/>',
    "nebula": '<path d="M15 39c-10-2-10-17 1-20 3-12 19-15 27-6 10-2 18 8 14 17 9 8 3 22-8 22H18c-11 0-14-10-3-13z"/><circle cx="30" cy="31" r="3" fill="currentColor"/><circle cx="43" cy="39" r="2" fill="currentColor"/>',
    "constellation": '<path d="m12 18 17 14 20-19M29 32l14 18M29 32 9 48"/><g fill="currentColor" stroke="none"><circle cx="12" cy="18" r="3"/><circle cx="29" cy="32" r="3"/><circle cx="49" cy="13" r="3"/><circle cx="43" cy="50" r="3"/><circle cx="9" cy="48" r="3"/></g>',
    "unknown": '<circle cx="32" cy="32" r="24"/><path d="M24 24c1-11 19-12 20-1 1 7-9 9-10 16m0 9v1"/>',
}


def write_icons():
    ICON_DIR.mkdir(parents=True, exist_ok=True)
    for key, content in ICONS.items():
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img">'
               f'<title>{escape(key.replace("_", " ").title())}</title>'
               f'<g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'
               f'{content}</g></svg>\n')
        (ICON_DIR / f"{key}.svg").write_text(svg, encoding="utf-8")


def write_constellation_diagrams():
    CONST_DIR.mkdir(parents=True, exist_ok=True)
    constellations = {r["abbreviation"]: r for r in csv.DictReader(
        (RAW / "korean_constellation_names/constellation_names_ko.csv").open(encoding="utf-8", newline=""))}
    segments = defaultdict(list)
    hip_ids = set()
    with (RAW / "constellation_lines/western_segments.csv").open(encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            a, b = int(row["hip_start"]), int(row["hip_end"])
            segments[row["abbreviation"]].append((a, b))
            hip_ids.update((a, b))
    stars = {}
    with (RAW / "hipparcos_esa_1997/hip_main.dat").open(encoding="ascii") as f:
        for line in f:
            try:
                number = int(line[8:14])
                ra, dec = float(line[51:63]), float(line[64:76])
                mag = float(line[41:46]) if line[41:46].strip() else 6.0
            except ValueError:
                continue
            if number in hip_ids:
                stars[number] = (ra, dec, mag)
    if hip_ids - stars.keys():
        raise ValueError(f"Missing HIP coordinates for {sorted(hip_ids - stars.keys())[:10]}")

    index = []
    for abbr, definition in sorted(constellations.items()):
        pairs = segments.get(abbr, [])
        identifiers = sorted({hip for pair in pairs for hip in pair})
        ras = [stars[hip][0] for hip in identifiers]
        center_angle = math.atan2(sum(math.sin(math.radians(x)) for x in ras),
                                  sum(math.cos(math.radians(x)) for x in ras))
        center_ra = math.degrees(center_angle) % 360
        center_dec = sum(stars[hip][1] for hip in identifiers) / len(identifiers)
        cosine = max(0.15, abs(math.cos(math.radians(center_dec))))
        projected = {}
        for hip in identifiers:
            ra, dec, mag = stars[hip]
            delta = ((ra - center_ra + 180) % 360) - 180
            projected[hip] = (delta * cosine, dec - center_dec, mag)
        max_extent = max(max(abs(x), abs(y)) for x, y, _ in projected.values()) or 1
        scale = 42 / max_extent
        coords = {hip: (50 + x * scale, 50 - y * scale, mag)
                  for hip, (x, y, mag) in projected.items()}
        paths = "".join(f'<path d="M{coords[a][0]:.2f},{coords[a][1]:.2f}L{coords[b][0]:.2f},{coords[b][1]:.2f}"/>'
                        for a, b in pairs)
        points = "".join(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{max(1.1, min(3.2, 3.2-(mag+1)*0.25)):.2f}"/>'
                         for x, y, mag in (coords[h] for h in identifiers))
        title = f'{definition["korean_name"]} ({definition["latin_name"]})'
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img">'
               f'<title>{escape(title)}</title>'
               f'<metadata>Derived from Stellarium Western sky culture 0.22.2 constellation line data. '
               f'CC BY-SA 4.0 International and Free Art License; attribution details in ASSET_ATTRIBUTION.md.</metadata>'
               f'<g fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">{paths}</g>'
               f'<g fill="currentColor" stroke="none">{points}</g></svg>\n')
        (CONST_DIR / f"{abbr}.svg").write_text(svg, encoding="utf-8")
        index.append({"abbreviation": abbr, "name_ko": definition["korean_name"],
                      "latin_name": definition["latin_name"], "asset": f"constellations/{abbr}.svg",
                      "line_segments": len(pairs), "star_points": len(identifiers)})
    if len(index) != 88:
        raise ValueError(f"Expected 88 constellation diagrams, got {len(index)}")
    (OUT / "constellation_icons_v1.json").write_text(
        json.dumps({"schema_version": 1, "items": index}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def write_attribution():
    text = """# AstraMap 도감 아이콘·별자리 그림 출처\n\n## 직접 제작한 분류 아이콘\n\n`icons/*.svg`는 일반 천체 유형을 구분하는 단순 도형을 이 프로젝트 생성 스크립트로 그린 파일이며 외부 사진·일러스트를 포함하지 않습니다. 색상은 `currentColor`를 따라 앱 테마가 결정합니다.\n\n## 별자리 윤곽 그림\n\n`constellations/*.svg`는 프로젝트에 보관된 `western_segments.csv`의 별 연결과 Hipparcos 좌표를 이용해 만든 도식입니다. 이 선 표현은 유일하거나 공식적인 IAU 별자리 그림이 아닙니다.\n\n- Credit: Stellarium team, Western sky culture, Stellarium 0.22.2.\n- Source: https://github.com/Stellarium/stellarium/blob/v0.22.2/skycultures/western/constellationship.fab\n- Upstream licence declaration: CC BY-SA 4.0 International Public License + Free Art License.\n- License texts: https://creativecommons.org/licenses/by-sa/4.0/ and https://artlibre.org/licence/lal/en/\n- The generated diagrams are adaptations of the credited line data. Retain this attribution and the applicable share-alike terms when redistributing them.\n\n이 도식 외에 천체 사진이나 망원경 관측 이미지는 포함하지 않습니다. Hipparcos 좌표와 Stellarium 선 자료 자체의 전체 앱 재배포 조건은 `data/Required_Data.md`의 사용 전 확인 항목에서 계속 추적합니다.\n"""
    (OUT / "ASSET_ATTRIBUTION.md").write_text(text, encoding="utf-8")


def main():
    write_icons()
    write_constellation_diagrams()
    write_attribution()
    print(f"Wrote {len(ICONS)} category icons and 88 constellation diagrams to {OUT}")


if __name__ == "__main__":
    main()
