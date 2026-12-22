"""Merge the Java registry dump with legacy metadata/search data for the site."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE = Path(__file__).resolve().parents[1]
JAVA = ROOT / "app" / "src" / "main" / "java" / "com" / "example" / "shkalakomglazgo"

LEGACY = [
    ("apache", "APACHE II", "Тяжесть состояния и прогноз в ОРИТ", "ICU", "ic_scale_apache", "icu", "icu", "icu"),
    ("bmi", "Индекс Массы Тела", "Индекс массы тела и категория веса", "NUTR", "ic_scale_bmi", "meta", "meta", "meta"),
    ("goldman", "Индекс Goldman", "Кардиальный риск перед операцией", "CARDIO", "ic_scale_goldman", "cardio", "cardio", "cardio"),
    ("infusion", "Калькулятор инфузий", "Дозы вазопрессоров и скорость инфузии", "DOSE", "ic_scale_infusion", "hemo", "hemo", "hemo"),
    ("skf", "Калькулятор СКФ", "Скорость клубочковой фильтрации", "RENAL", "ic_scale_skf", "renal", "renal", "renal"),
    ("caprini", "Шкала Caprini", "Риск венозных тромбоэмболий", "VTE", "ic_scale_caprini", "hemo", "hemo", "hemo"),
    ("glasgow", "Шкала Ком Глазго", "Уровень сознания, включая GCS-P", "NEURO", "ic_scale_gcs", "neuro", "neuro", "neuro"),
    ("curb", "Шкала CURB-65", "Тяжесть внебольничной пневмонии", "RESP", "ic_scale_curb", "resp", "resp", "resp"),
    ("grace", "Шкала GRACE", "Риск при остром коронарном синдроме", "CARDIO", "ic_scale_grace", "cardio", "cardio", "cardio"),
    ("heart", "Шкала HEART", "Риск сердечных событий при боли в груди", "CARDIO", "ic_scale_heart", "cardio", "cardio", "cardio"),
    ("mods", "Шкала MODS", "Полиорганная недостаточность", "ICU", "ic_scale_mods", "icu", "icu", "icu"),
    ("news2", "Шкала NEWS 2", "Раннее предупреждение у взрослых", "RESP", "ic_scale_news2", "alert", "alert", "alert"),
    ("pews", "Шкала PEWS", "Раннее предупреждение у детей", "PEDS", "ic_scale_pews", "peds", "peds", "peds"),
    ("port", "Шкала PORT (PSI)", "Индекс тяжести пневмонии PSI", "RESP", "ic_scale_port", "resp", "resp", "resp"),
    ("rass", "Шкала RASS", "Седация и возбуждение", "NEURO", "ic_scale_rass", "neuro", "neuro", "neuro"),
    ("saps", "Шкала SAPS II", "Прогноз летальности в ОРИТ", "ICU", "ic_scale_saps", "icu", "icu", "icu"),
    ("smartcop", "Шкала SMART-COP", "Потребность в респираторной поддержке", "RESP", "ic_scale_smartcop", "resp", "resp", "resp"),
    ("sofa", "Шкала SOFA", "Дисфункция органов при сепсисе", "ICU", "ic_scale_sofa", "icu", "icu", "icu"),
    ("qsofa", "Шкала qSOFA", "Быстрый скрининг сепсиса", "ICU", "ic_scale_qsofa", "alert", "alert", "alert"),
]

CATEGORY_RU = {
    "ICU": "ОРИТ", "ABG": "КЩС и оксигенация", "NEURO": "Неврология", "RESP": "Дыхание",
    "CARDIO": "Кардиология", "ANESTH": "Анестезиология", "RENAL": "Почки", "HEPATO": "Печень",
    "HEMO": "Коагуляция", "GI": "ЖКТ", "VTE": "ВТЭО", "NUTR": "Питание", "DOSE": "Дозы",
    "TRAUMA": "Травма", "PEDS": "Педиатрия",
}


def extract_aliases() -> dict:
    text = (JAVA / "ScaleAliases.java").read_text(encoding="utf-8")
    result = {}
    for match in re.finditer(r'put\("([^"]+)"((?:\s*,\s*"[^"]*")*)\);', text):
        result[match.group(1)] = re.findall(r'"([^"]*)"', match.group(2))
    return result


def extract_related() -> dict:
    text = (JAVA / "RelatedScales.java").read_text(encoding="utf-8")
    result = {}
    for match in re.finditer(r'put\("([^"]+)"((?:\s*,\s*"[^"]*")*)\);', text):
        result[match.group(1)] = re.findall(r'"([^"]*)"', match.group(2))
    return result


def main() -> None:
    dump = json.loads((SITE / "data" / "scale-meta.json").read_text(encoding="utf-8"))
    scales = []
    for tag, title, subtitle, category, icon, hero, color, soft in LEGACY:
        soft_var = soft if soft.endswith("_soft") else soft + "_soft"
        scales.append({
            "tag": tag, "title": title, "subtitle": subtitle,
            "source": "", "category": category, "icon": icon, "hero": hero,
            "color": color, "soft": soft_var, "legacy": True, "fields": [],
        })
    for spec in dump["scales"]:
        cat = spec["category"]
        cat_info = dump["categories"][cat]
        hero = cat_info["hero"].replace("bg_hero_", "")
        color = cat_info["color"].replace("cat_", "")
        soft = cat_info["soft"].replace("cat_", "")
        scales.append({
            **spec, "hero": hero, "color": color, "soft": soft, "legacy": False,
        })
    # Sort alphabetically the same way the app does: Latin first, then Cyrillic,
    # with qSOFA pinned right after SOFA.
    def sort_key(scale):
        title = scale["title"]
        if title.startswith("Шкала "):
            title = title[6:]
        return title.lower()

    ordered = sorted(scales, key=sort_key)
    q = next(s for s in ordered if s["tag"] == "qsofa")
    ordered = [s for s in ordered if s["tag"] != "qsofa"]
    sofa_index = next(i for i, s in enumerate(ordered) if s["tag"] == "sofa")
    ordered.insert(sofa_index + 1, q)
    for s in ordered:
        s["aliases"] = extract_aliases().get(s["tag"], [])
    meta = {
        "version": "2.2",
        "scaleCount": 62,
        "categories": {
            key: {"label": value, "hero": dump["categories"][key]["hero"].replace("bg_hero_", ""),
                  "color": dump["categories"][key]["color"].replace("cat_", ""),
                  "soft": dump["categories"][key]["soft"].replace("cat_", "")}
            for key, value in CATEGORY_RU.items()
        },
        "scales": ordered,
        "related": extract_related(),
        "legacyOrder": [x[0] for x in LEGACY],
    }
    target = SITE / "data" / "site-meta.json"
    target.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    js_target = SITE / "js" / "meta.js"
    js_target.write_text(
        "/* Generated by tools/build_meta.py from the Android app registry. */\n"
        "window.ShkalaMeta = " + json.dumps(meta, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"meta: {len(ordered)} scales -> {js_target} ({js_target.stat().st_size / 1024:.0f} KB)")
    print("order:", ", ".join(s["tag"] for s in ordered))


if __name__ == "__main__":
    main()
