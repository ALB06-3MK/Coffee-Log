"""Write reproducible coverage tables for the current public snapshot."""
from collections import Counter
import json
from pathlib import Path
from urllib.parse import urlsplit

from crawl_catalog import CACHE, OUTPUT, ROOT


def main():
    catalog = json.loads(OUTPUT.read_text(encoding="utf8"))
    report = json.loads((CACHE / "report.json").read_text(encoding="utf8"))
    audit = json.loads((CACHE / "audit.json").read_text(encoding="utf8"))
    stores = ["modernsupply.com.sa", "wtr.sa"]
    counts = {site: Counter() for site in stores}
    for row in catalog:
        for site in {urlsplit(s["url"]).netloc for s in row["sources"]}:
            counts[site][row["roaster"]] += 1
    lines = ["## Published catalog coverage", "", f"{len(catalog)} distinct entries. A shared bean counts once per store.",
             "", "| Store | Roasters | Beans |", "| --- | ---: | ---: |"]
    for site in stores:
        lines.append(f"| {site} | {len(counts[site])} | {sum(counts[site].values())} |")
    lines += ["", "### Discovery and exclusions", "", "```json", json.dumps(report, ensure_ascii=False, indent=2), "```",
              "", "### Per-roaster counts", "", "| Roaster | Modern Supply | WTR |", "| --- | ---: | ---: |"]
    for name in sorted(set(counts[stores[0]]) | set(counts[stores[1]])):
        lines.append(f"| {name.replace('|', '/')} | {counts[stores[0]][name]} | {counts[stores[1]][name]} |")
    lines += ["", "### Random live audit", "",
              "Seed 20261126. Compared the selected source document with the published name, origin, region, variety, process, roast and roast date. Blank fields in the snapshot can account for differences.",
              "", "| Product | Differences |", "| --- | --- |"]
    for item in audit:
        result = item.get("error") or ", ".join(item["differences"]) or "Matched"
        lines.append(f"| [{item['name'].replace('|', '/')}]({item['url']}) | {result} |")
    doc = ROOT / "docs/reference-data.md"
    intro = doc.read_text(encoding="utf8").split("## Published catalog coverage")[0].rstrip()
    doc.write_text(intro + "\n\n" + "\n".join(lines) + "\n", encoding="utf8")


if __name__ == "__main__":
    main()
