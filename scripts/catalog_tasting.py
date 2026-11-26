"""Enrich the published catalog from already cached product pages, entirely offline."""
import gzip
import hashlib
import json
import re

from build_reference import ProductPage, product_facts, split_label
from crawl_catalog import CACHE, OUTPUT, canonical, key

LABELS = {
    key(label): field
    for field, labels in {
        "tastingNotes": ("الإيحاءات", "إيحاءات", "إيحاءات النكهة", "إيحاءات الكوب", "النكهات",
                         "نكهات", "Tasting notes", "Flavor notes", "Flavour notes"),
        "body": ("القوام", "قوام", "قوام القهوة", "Body", "Mouthfeel"),
    }.items()
    for label in labels
}


def tasting_facts(lines):
    facts = {}
    notes = []
    for line in lines:
        label, value = split_label(line.strip(" •▪-"))
        field = LABELS.get(key(label))
        if not field or not value or re.search(r"[:：!?؟]", value):
            continue
        if field == "body" and len(value.split()) <= 4:
            facts.setdefault("body", value)
        if field == "tastingNotes":
            parts = re.split(r"\s*(?:[،,|؛;]|\s[-–.]\s)\s*", value)
            if all(1 <= len(part.split()) <= 6 for part in parts):
                notes.extend(parts)
    if notes:
        facts["tastingNotes"] = list(dict.fromkeys(notes))
    process = product_facts(lines).get("process")
    if process:
        facts["process"] = process
    return facts


def enrich():
    catalog = json.loads(OUTPUT.read_text(encoding="utf8"))
    for row in catalog:
        for source in row.get("sources") or [{"url": row["sourceUrl"]}]:
            digest = hashlib.sha256(canonical(source["url"]).encode()).hexdigest()
            path = CACHE / (digest + ".gz")
            if not path.is_file():
                continue
            with gzip.open(path, "rt", encoding="utf8") as response:
                facts = tasting_facts(ProductPage(response.read()).lines())
            for field, value in facts.items():
                if field == "tastingNotes":
                    row[field] = list(dict.fromkeys(row.get(field, []) + value))
                else:
                    row.setdefault(field, value)
    temp = OUTPUT.with_suffix(".tasting.tmp")
    temp.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf8")
    temp.replace(OUTPUT)
    return catalog


if __name__ == "__main__":
    enrich()
