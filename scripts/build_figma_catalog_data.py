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

SOLAR_DESCRIPTIONS = {
    "sun": "태양은 태양계에서 유일한 항성이자 지구에 빛과 열을 보내는 중심 천체입니다. 중심부에서 수소가 헬륨으로 바뀌는 핵융합이 일어나며, 표면의 흑점과 바깥 대기인 코로나는 태양 활동을 보여 줍니다.",
    "moon": "달은 지구 주위를 도는 유일한 자연위성으로, 표면에는 충돌구와 어두운 현무암 평원이 펼쳐져 있습니다. 자전 주기와 공전 주기가 거의 같아 지구에서는 늘 비슷한 한쪽 면을 보며, 태양·지구·달의 위치에 따라 위상이 달라집니다.",
    "mercury": "수성은 태양에 가장 가까운 행성이자 태양계에서 가장 작은 행성입니다. 대기가 거의 없어 표면에 오래된 충돌구가 잘 남아 있고, 태양 주위를 88일 만에 한 바퀴 돕니다. 하늘에서 태양과 가까이 보이므로 해 뜨기 전이나 해 진 직후 짧은 시간에 관측할 수 있습니다.",
    "venus": "금성은 지구와 크기가 비슷한 암석 행성이지만, 두꺼운 이산화탄소 대기와 강한 온실효과 때문에 표면이 태양계 행성 중 가장 뜨겁습니다. 구름이 표면을 가려 맨눈으로는 지형을 볼 수 없고, 지구에서는 해 뜨기 전 동쪽이나 해 진 뒤 서쪽 하늘에서 밝게 보이는 때가 많습니다.",
    "earth": "지구는 액체 상태의 물이 표면에 안정적으로 존재하고 생명체가 확인된 태양계 행성입니다. 대기와 자기장이 태양 복사와 작은 천체의 충돌로부터 표면을 보호하며, 달과 함께 움직이는 이 행성의 위치가 우리가 보는 밤하늘의 기준이 됩니다.",
    "mars": "화성은 철 산화물이 섞인 표면 때문에 붉게 보이는 암석 행성입니다. 태양계에서 가장 큰 화산인 올림푸스산과 거대한 협곡 마리너 계곡이 있으며, 얇은 대기와 극지의 얼음도 탐사 대상입니다. 지구와의 거리가 달라지면서 겉보기 밝기와 관측하기 좋은 시기가 크게 바뀝니다.",
    "jupiter": "목성은 태양계에서 가장 큰 행성으로, 수소와 헬륨이 주성분인 거대 가스 행성입니다. 대기의 띠와 거대한 폭풍인 대적점이 특징이며, 갈릴레이 위성인 이오·유로파·가니메데·칼리스토는 작은 망원경으로도 목성 양옆의 점처럼 보일 수 있습니다.",
    "saturn": "토성은 얼음과 암석 조각으로 이루어진 넓고 얇은 고리가 둘러싼 가스 행성입니다. 고리는 작은 망원경에서도 구분할 수 있지만, 지구에서 보는 고리의 기울기는 토성과 지구의 공전에 따라 달라집니다. 타이탄과 엔셀라두스처럼 대기나 지하 바다의 가능성으로 주목받는 위성도 거느립니다.",
    "uranus": "천왕성은 대기에 메테인이 있어 청록색으로 보이는 얼음 거대 행성입니다. 자전축이 공전 궤도면에 거의 누워 있어 계절이 극단적으로 길고, 희미한 고리와 여러 위성을 거느립니다. 맨눈으로는 찾기 어려워 어두운 하늘과 쌍안경 또는 망원경이 필요합니다.",
    "neptune": "해왕성은 태양에서 가장 먼 여덟 번째 행성으로, 메테인이 섞인 대기와 짙은 푸른빛이 특징인 얼음 거대 행성입니다. 태양을 한 바퀴 도는 데 약 165년이 걸리고, 위성 트리톤은 해왕성과 반대 방향으로 공전합니다. 너무 어두워 맨눈으로 볼 수 없으며 위치를 확인할 광학 장비가 필요합니다.",
    "pluto": "명왕성은 해왕성 바깥 카이퍼대에 있는 왜소행성입니다. 얼음으로 된 산과 질소 얼음 평원, 얇은 대기가 확인됐으며 큰 위성 카론과 서로의 공통 질량중심을 돕니다. 멀고 어두워 맨눈 관측 대상은 아니지만, 태양계 외곽 천체를 이해하는 데 중요한 탐사 대상입니다.",
}

CONSTELLATION_FEATURES = {
    "And": ("안드로메다은하(M31)가 있는 가을철 북쪽 하늘의 별자리", "페가수스자리 사각형에서 북동쪽으로 이어지는 별을 따라 찾습니다. 안드로메다은하(M31)는 맨눈으로도 희미한 얼룩처럼 보일 수 있지만, 도심에서는 어두운 하늘이나 쌍안경이 필요합니다."),
    "Aql": ("견우성 알타이르가 있는 여름철 별자리", "알타이르는 독수리자리의 밝은 별로, 베가와 데네브를 잇는 여름철 대삼각형의 한 꼭짓점입니다. 알타이르 양옆의 별과 함께 짧은 일렬 모양을 찾아보면 별자리의 중심을 잡기 쉽습니다."),
    "Ari": ("황도 위에 놓인 작은 별자리", "밝은 별이 많지는 않지만 하말을 기준으로 나란히 이어지는 별을 찾을 수 있습니다. 황도 부근에 있어 행성이나 달이 이 영역을 지나는 모습도 관측됩니다."),
    "Aur": ("카펠라와 여러 산개성단으로 알려진 북쪽 하늘의 별자리", "밝은 별 카펠라를 먼저 찾으면 마차부자리의 위치를 잡기 쉽습니다. M36·M37·M38 산개성단이 같은 별자리에 있어 쌍안경이나 작은 망원경으로 살펴볼 만합니다."),
    "Boo": ("목동자리의 밝은 별 아르크투루스가 이끄는 봄철 별자리", "아르크투루스는 북두칠성 손잡이의 곡선을 이어 내려가면 찾을 수 있습니다. 별자리의 길게 휘어진 모양을 따라가면 주변의 북쪽 하늘도 익히기 좋습니다."),
    "CMa": ("밤하늘에서 가장 밝게 보이는 별 시리우스가 있는 별자리", "시리우스는 오리온자리 허리띠의 세 별을 남동쪽으로 이어 찾을 수 있습니다. 밝은 시리우스와 주변 별의 배치를 함께 보면 큰개자리의 윤곽이 드러납니다."),
    "Cas": ("북극성 주변을 도는 W자 모양의 별자리", "카시오페이아자리는 계절에 따라 북쪽 하늘에서 W 또는 M처럼 보입니다. 북두칠성과 함께 북극성을 찾는 길잡이로 쓸 수 있습니다."),
    "Cyg": ("데네브와 북십자성 모양으로 유명한 여름철 별자리", "데네브는 여름철 대삼각형의 한 꼭짓점입니다. 데네브에서 은하수를 가로지르는 별줄기를 따라가면 북십자성 모양을 찾을 수 있습니다."),
    "Gem": ("쌍둥이 형제의 이름을 딴 겨울철 별자리", "카스토르와 폴룩스가 나란히 빛나는 두 머리 부분을 이룹니다. 두 별에서 아래쪽으로 이어지는 평행한 별줄기가 별자리의 특징적인 모양입니다."),
    "Her": ("헤라클레스자리 구상성단 M13으로 잘 알려진 북쪽 별자리", "네 별이 만드는 중앙의 사각형을 먼저 찾으면 헤라클레스자리의 위치를 잡을 수 있습니다. M13은 맨눈으로는 어두운 곳에서 희미하게 보이고, 쌍안경이나 망원경으로 별 무리의 모습을 더 잘 확인할 수 있습니다."),
    "Lyr": ("밝은 별 베가와 작은 평행사변형으로 찾는 여름철 별자리", "베가는 여름철 대삼각형을 이루는 별 중 하나입니다. 베가 옆의 작은 평행사변형 안에는 고리성운 M57이 있어 망원경 관측 대상으로 유명합니다."),
    "Ori": ("베텔게우스와 리겔, 오리온의 허리띠로 익숙한 겨울철 별자리", "나란히 놓인 세 별이 오리온의 허리띠입니다. 붉은 베텔게우스와 푸른빛 리겔이 허리띠 양쪽에 자리하며, 허리띠 아래쪽의 오리온성운 M42는 별이 태어나는 가스 구름입니다."),
    "Per": ("변광성 알골과 이중성단으로 알려진 북쪽 하늘의 별자리", "알골은 밝기가 주기적으로 변하는 식쌍성으로, 맨눈으로도 며칠에 걸친 밝기 변화를 비교할 수 있습니다. NGC 869와 NGC 884의 이중성단은 쌍안경으로 찾기 좋은 대상입니다."),
    "Sgr": ("은하수 중심 방향과 여러 성운·성단이 모여 있는 궁수자리", "북반구에서는 여름 남쪽 하늘 낮은 곳에서 찾을 수 있습니다. 주전자 모양의 별 배치가 길잡이가 되며, 이 방향에는 라군성운(M8)과 여러 산개·구상성단이 모여 있습니다."),
    "Tau": ("황소자리의 알데바란과 플레이아데스 성단으로 친숙한 별자리", "붉은빛 알데바란과 V자 모양의 히아데스 성단을 먼저 찾고, 그 위쪽에서 플레이아데스 성단(M45)을 살펴볼 수 있습니다. 황도에 놓여 있어 달과 행성이 이 부근을 지나는 일도 있습니다."),
    "UMa": ("북두칠성을 포함하며 북극성을 찾는 길잡이가 되는 큰곰자리", "큰곰자리 전체는 북두칠성보다 훨씬 넓은 하늘 영역을 차지합니다. 국자 모양의 일곱 별에서 바깥쪽 두 별을 이어가면 북극성을 찾을 수 있습니다."),
    "Vir": ("스피카와 처녀자리 은하단으로 유명한 넓은 봄철 별자리", "북두칠성 손잡이의 곡선을 따라가면 아르크투루스를 지나 스피카에 닿습니다. 처녀자리의 넓은 영역에는 수많은 은하가 모여 있으며, 대부분은 어두운 하늘과 망원경이 있어야 관측할 수 있습니다."),
}

def solar_description(body, fallback):
    return SOLAR_DESCRIPTIONS.get(body, fallback)


def stellar_description(item):
    name = item.get("display_name") or item["name_iau"]
    constellation = (item.get("constellation") or {}).get("name_ko")
    spectral = item.get("spectral_type")
    photometry = item.get("photometry") or {}
    magnitude = photometry.get("johnson_v_mag")
    distance_pc = item.get("distance_pc")
    distance_ly = round(distance_pc * 3.261563777) if distance_pc and distance_pc > 0 else None
    absolute_magnitude = None
    if magnitude is not None and distance_pc and distance_pc > 0:
        absolute_magnitude = magnitude - 5 * math.log10(distance_pc) + 5
    designation = item.get("bayer_or_catalog_designation")

    class_name = None
    if spectral:
        letter = spectral[0].upper()
        class_name = {"O": "매우 뜨거운 청색 계열", "B": "청백색 계열", "A": "백색 계열", "F": "황백색 계열", "G": "황색 계열", "K": "주황색 계열", "M": "붉은색 계열"}.get(letter)
    luminosity = None
    if spectral:
        suffix = spectral.upper()
        if "VII" in suffix or "D" == suffix[:1]:
            luminosity = "백색왜성"
        elif "I" in suffix and "III" not in suffix and "IV" not in suffix:
            luminosity = "초거성"
        elif "III" in suffix:
            luminosity = "거성"
        elif "IV" in suffix:
            luminosity = "준거성"
        elif "V" in suffix:
            luminosity = "주계열성"

    if class_name and luminosity:
        identity = f"분광형은 {spectral}이며, {class_name} {luminosity}로 분류됩니다."
    elif class_name:
        identity = f"분광형은 {spectral}이며, {class_name} 별에 해당합니다."
    elif luminosity:
        identity = f"분광형 {spectral}로 분류되는 {luminosity}입니다."
    else:
        identity = "현재 자료에서 분광형을 확인할 수 없는 항성입니다."

    if constellation and designation:
        intro = f"{name}은 {constellation}의 {designation}으로 등록된 별입니다."
    elif constellation:
        intro = f"{name}은 {constellation} 방향에서 볼 수 있는 별입니다."
    else:
        intro = f"{name}은 국제천문연맹의 항성명 목록에 오른 별입니다."

    details = [identity]
    if magnitude is not None:
        if magnitude <= 1:
            brightness = "겉보기등급이 낮아 밤하늘에서 밝게 보이는 별에 속합니다."
        elif magnitude <= 3:
            brightness = "겉보기등급은 맨눈으로 찾을 수 있는 밝기 범위에 있습니다."
        elif magnitude <= 6:
            brightness = "겉보기등급은 어두운 하늘에서 맨눈으로 볼 수 있는 범위에 가깝습니다."
        else:
            brightness = "겉보기 밝기가 낮아 맨눈 관측은 어렵고 광학 장비가 필요합니다."
        details.append(f"Johnson V 겉보기등급은 {magnitude:.2f}입니다. {brightness}")
    if distance_ly is not None:
        details.append(f"시차로 계산한 거리는 약 {distance_ly:,}광년입니다.")
    if absolute_magnitude is not None:
        details.append(f"10파섹 거리에서의 밝기로 환산한 절대등급은 약 {absolute_magnitude:.2f}이며, 성간 먼지에 의한 감광은 보정하지 않은 값입니다.")
    if item.get("name_origin"):
        language = item.get("name_language")
        origin_phrase = {"Arabic": "아랍어", "Latin": "라틴어", "Greek": "그리스어", "Chinese": "중국어", "Sanskrit": "산스크리트어"}.get(language)
        if origin_phrase:
            details.append(f"이름의 어원은 {origin_phrase} 전승과 관련이 있습니다.")
    return " ".join([intro, *details])


def constellation_description(item):
    code = item["abbreviation"]
    name = item["name_ko"]
    latin = item["latin_name"]
    feature = CONSTELLATION_FEATURES.get(code)
    if feature:
        return f"{name}({latin})는 {feature[0]}입니다. {feature[1]} 별자리 선은 하늘에서 별을 찾기 위한 약속이며, 선으로 이어진 별들이 실제로 가까운 한 무리라는 뜻은 아닙니다."
    lines = item["line_segment_count"]
    if lines <= 2:
        pattern = "공식 별자리 선으로 연결된 별이 적어 주변 별자리와 함께 위치를 확인하는 편이 좋습니다."
    elif lines <= 6:
        pattern = "대표 별들을 잇는 간결한 별자리 선이 하늘에서의 위치를 가늠하는 데 도움을 줍니다."
    else:
        pattern = "여러 별자리 선이 이어져 있어 밝은 별부터 차례로 따라가며 모양을 확인할 수 있습니다."
    return (f"{name}({latin})는 국제천문연맹이 정한 하늘의 88개 구역 가운데 하나입니다. "
            f"별자리 선은 실제 별을 보기 쉽게 잇는 관습적인 그림이며, 구성 별은 서로 다른 거리에 놓인 독립된 항성입니다. {pattern}")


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
    details = read_json(CATALOG / "encyclopedia_details_v1.json")
    curated_star_descriptions = {item["id"]: item["description_ko"] for item in details.get("stars", [])}
    curated_constellation_descriptions = {item["id"]: item["description_ko"] for item in details.get("constellations", [])}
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
            "description": solar_description(body, item["description_ko"]),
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
            "description": curated_star_descriptions.get(item["id"]) or stellar_description(item),
            "observationNote": item.get("observation_note_ko") or "관측 가능 여부는 시각, 고도, 날씨와 주변 밝기에 따라 달라집니다.",
            "raHours": astrometry["ra_deg"] / 15,
            "decDegrees": astrometry["dec_deg"],
            "coordinateEpoch": float(epoch_match.group(0)) if epoch_match else 2000.0,
            "distanceLy": (item.get("distance_pc") * 3.261563777) if item.get("distance_pc") and item["distance_pc"] > 0 else None,
            "absoluteMagnitude": (item["photometry"]["johnson_v_mag"] - 5 * math.log10(item["distance_pc"]) + 5)
                if item.get("photometry", {}).get("johnson_v_mag") is not None and item.get("distance_pc") and item["distance_pc"] > 0 else None,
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
            "description": curated_constellation_descriptions.get(item["id"]) or constellation_description(item),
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
