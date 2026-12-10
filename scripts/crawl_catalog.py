"""Collect reviewed public coffee catalogs, with a resumable local response cache."""
import argparse
from collections import Counter
from datetime import date
import gzip
from html import unescape
from html.parser import HTMLParser
import hashlib
import json
from pathlib import Path
import random
import re
import subprocess
import time
from urllib.error import URLError
from urllib.parse import quote, unquote, urlsplit

from build_reference import (
    MODERN, WTR, MODERN_CATEGORIES, ProductPage, Robots, StoreReader, clean, leading_origin,
    normalized, numbers, product_facts, sitemap_links, split_label, store_path,
)

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "data/cache"
OUTPUT = ROOT / "public/reference-beans.json"
WEIGHT = re.compile(r"(?<!\d)(\d+(?:[.,٫]\d+)?)\s*(كيلو(?:\s*جرام)?|كجم|kg|غرام|جرام|جم|غ|g|ج|ك)(?!\w)", re.I)
NON_BEAN = re.compile(r"(?<!\w)(كبسولات|كبسوله|اظرف|اكياس تقطير|فلتر ورقي|فلاتر|طاحونه|ابريق|كوب سيراميك|اكواب|ماكينه|مكينه|سيروب|شاي|ماتشا|مقطره|capsules?|filters?|grinder|mug)(?!\w)")
ORIGINS = {"اثيوبيا": "إثيوبيا", "اثيوبي": "إثيوبيا", "كولومبيا": "كولومبيا", "كولومبي": "كولومبيا",
           "اليمن": "اليمن", "البرازيل": "البرازيل", "كينيا": "كينيا", "كوستاريكا": "كوستاريكا",
           "السلفادور": "السلفادور", "هندوراس": "هندوراس", "غواتيمالا": "غواتيمالا", "اوغندا": "أوغندا"}

def key(text):
    return " ".join(normalized(text).translate(str.maketrans("ةى", "هي")).split())

def canonical(url):
    return urlsplit(url)._replace(path=quote(unquote(urlsplit(url).path), safe="/-"), fragment="").geturl()

def title_facts(title):
    title = numbers(title)
    weights = set()
    for amount, unit in WEIGHT.findall(title):
        grams = float(amount.replace("٫", ".").replace(",", ".")) * (1000 if unit.lower() in ("ك", "كجم", "kg") or "كيلو" in unit else 1)
        if grams > 0:
            weights.add(grams)
    return clean(WEIGHT.sub("", title)).strip(" |–-"), sorted(weights)

class ProductHeading(HTMLParser):
    def __init__(self):
        super().__init__()
        self.heading = []
        self.active = False
        self.meta = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "h1":
            self.active = True
        if tag == "meta" and attrs.get("property") == "og:title":
            self.meta = attrs.get("content", "")

    def handle_endtag(self, tag):
        if tag == "h1":
            self.active = False

    def handle_data(self, data):
        if self.active:
            self.heading.append(data)


ROASTER_WORDS = re.compile(r"^(?:coffee-)?(?:coffee-beans-)?|-?(?:roasters?|roastery|roasting)$", re.I)


def category_english(url, label):
    """English roaster name taken only from the store's own category slug or label."""
    latin = re.findall(r"[A-Za-z][A-Za-z0-9 ]*", label)
    if latin:
        return " ".join(part.strip() for part in latin).strip()
    slug = unquote(urlsplit(url).path.rstrip("/").rsplit("/", 1)[-1])
    if not re.fullmatch(r"[a-z0-9-]+", slug):
        return ""
    words = ROASTER_WORDS.sub("", slug).strip("-")
    return " ".join(word[:1].upper() + word[1:] for word in words.split("-") if word)


def parse_item(title, url, category="", html="", category_en=""):
    site = urlsplit(url).netloc
    if not title and html:
        header = ProductHeading()
        header.feed(html)
        title = clean(" ".join(header.heading)) or header.meta
    name, weights = title_facts(unescape(title))
    if NON_BEAN.search(key(name)):
        return None, "non-coffee"
    page = ProductPage(html)
    product = next((n for n in page.structured if n.get("@type") == "Product"), {})
    brand = product.get("brand") or {}
    brand = brand.get("name", "") if isinstance(brand, dict) else str(brand)
    segments = [clean(part) for part in brand.split("|")]
    english = category_en or next((part for part in segments if re.search("[A-Za-z]", part) and not re.search("[ء-ي]", part)), "")
    roaster = category or segments[0]
    if site == urlsplit(MODERN).netloc and "|" in name:
        prefix, name = name.split("|", 1)
        roaster = category or prefix.strip() or roaster
    elif site == urlsplit(WTR).netloc:
        name = name.split("|")[0]
    roaster = re.sub(r"^محمص[ةه]\s+", "", roaster).strip()
    if key(roaster) in {key("الفارس الأسود"), key("بلاك نايت"), "black knight"}:
        roaster, english = "بلاك نايت", "Black Knight"
    name = name.strip(" |–-")
    for edge in [roaster, segments[0]]:
        if edge:
            name = re.sub(r"^" + re.escape(edge) + r"\s*[-|]\s*|\s*[-|]\s*" + re.escape(edge) + "$", "", name).strip()
    lines = page.lines()
    facts = product_facts(lines)
    origin = leading_origin(name) or ORIGINS.get(key(name.split(" ")[0]))
    if origin:
        facts.setdefault("origin", origin)
        name = re.sub(r"^[^\s/-]+[\s/-]+", "", name) or name
    ending = re.search(r"\s+[-–]\s*([^–-]+)$", name)
    if ending:
        country = leading_origin(ending[1]) or ORIGINS.get(key(ending[1]))
        if country and key(ending[1]) in {key(country), *ORIGINS}:
            facts.setdefault("origin", country)
            name = name[:ending.start()].strip()
    for line in lines:
        label, region = split_label(line)
        if label in ("المنطقة", "region", "المنطقه", "الاقليم") and 0 < len(region) <= 60:
            facts["region"] = region
    joined = re.match(r"^(.+?)\s+[–-]\s+(?:منطق[ةه]\s+)?(.+)$", facts.get("origin", ""))
    if joined and leading_origin(joined[1]) and len(joined[2]) <= 40:
        facts["origin"] = joined[1].strip()
        facts.setdefault("region", joined[2].strip())
    if not category and not (facts.get("variety") or facts.get("process") or origin or re.search("خلطه|بلند|blend", key(name))):
        return None, "unclassified"
    if not name or not roaster:
        return None, "missing-identity"
    record = dict(name=name, roaster=unescape(roaster), origin="")
    record.update(facts)
    record.update(sourceUrl=canonical(url), sources=[{"site": site, "url": canonical(url)}], weightsG=weights)
    if english:
        record["roasterEn"] = english
    return record, None

class Reader(StoreReader):
    def __init__(self):
        super().__init__()
        self.browser = None

    def read(self, url, fresh=False):
        url = canonical(url)
        parts = urlsplit(url)
        if parts.scheme != "https" or parts.netloc not in self.robots or not self.robots[parts.netloc].allows(url):
            raise ValueError("URL outside permitted scope: " + url)
        path = CACHE / (hashlib.sha256(url.encode()).hexdigest() + ".gz")
        if path.exists() and not fresh:
            with gzip.open(path, "rt", encoding="utf8") as f:
                return f.read()
        for attempt in range(3):
            try:
                if parts.netloc == "wtr.sa" and re.search(r"/p\d+$", parts.path):
                    if not self.browser:
                        self.browser = subprocess.Popen(["node", str(ROOT / "scripts/wtr_transport.mjs")], stdin=subprocess.PIPE,
                            stdout=subprocess.PIPE, encoding="utf8")
                    delay = max(1, self.robots[parts.netloc].delay)
                    time.sleep(max(0, (self.last_request or 0) + delay - time.monotonic()))
                    self.last_request = time.monotonic()
                    self.browser.stdin.write(json.dumps(url) + "\n")
                    self.browser.stdin.flush()
                    reply = json.loads(self.browser.stdout.readline())
                    if reply["status"] >= 500:
                        raise OSError("Temporary server failure")
                    if reply["status"] not in (200, 404, 410):
                        raise ValueError(f"HTTP {reply['status']}: {url}")
                    body = reply["text"]
                else:
                    body = self.get(url, missing_ok=True) or ""
                if re.search(r"<title>[^<]*(just a moment|captcha|access denied)", body, re.I):
                    raise ValueError("Store challenge: " + url)
                break
            except (OSError, URLError):
                if attempt == 2:
                    raise
                time.sleep(2 ** (attempt + 1))
        tmp = path.with_suffix(".tmp")
        with gzip.open(tmp, "wt", encoding="utf8") as f:
            f.write(body)
        tmp.replace(path)
        return body

def products(reader, base):
    index = reader.read(base + ("/sitemap.xml" if base == MODERN else "/ar/sitemap.xml"))
    urls = set()
    for link in sitemap_links(index, "sitemap"):
        if "categories" in link or "pages" in link:
            continue
        pattern = r"/products/[^/]+" if base == MODERN else r"/ar/[^/]+/p\d+"
        urls.update(canonical(u) for u in sitemap_links(reader.read(link), "url") if store_path(u, base, pattern))
    return urls

def category_listings(reader):
    seed = reader.read(MODERN + MODERN_CATEGORIES[0][0])
    menu = seed.split('id="listcat_347018">', 1)[1].split("</div>", 1)[0]
    categories = re.findall(r'<a href="([^"]*/categories/[^"]+)">([^<]+)</a>', menu)
    listed = {}
    for url, label in categories:
        first = canonical(url)
        seen = set()
        page_number = 1
        while True:
            html = reader.read(first + (f"?page={page_number}" if page_number > 1 else ""))
            listing = next((n for n in ProductPage(html).structured if n.get("@type") == "ItemList"), {})
            items = listing.get("itemListElement", [])
            english = category_english(url, label)
            new = {canonical(i["url"]): (i["name"], label, english) for i in items if i.get("url") and i.get("name")}
            if not new.keys() - seen:
                break
            listed.update(new)
            seen.update(new)
            if len(new) < 20:
                break
            page_number += 1
    return listed

def merge(records):
    result = {}
    for row in records:
        identity = (key(row["roaster"]), key(row["name"]))
        variants = result.setdefault(identity, [])
        match = next((v for v in variants if all(
            not row.get(f) or not v.get(f) or key(v[f]) == key(row[f])
            for f in ("origin", "variety", "process", "roast")
        )), None)
        if match is None:
            variants.append(dict(row))
            continue
        for field, value in row.items():
            if not match.get(field):
                match[field] = value
        match["weightsG"] = sorted(set(match.get("weightsG", [])) | set(row.get("weightsG", [])))
        sources = match["sources"] + row["sources"]
        match["sources"] = list({s["url"]: s for s in sources}.values())
    english = {}
    for variants in result.values():
        for row in variants:
            if row.get("roasterEn"):
                english.setdefault(key(row["roaster"]), row["roasterEn"])
    for variants in result.values():
        for row in variants:
            if not row.get("roasterEn") and key(row["roaster"]) in english:
                row["roasterEn"] = english[key(row["roaster"])]
    return sorted((v for variants in result.values() for v in variants), key=lambda row: (key(row["roaster"]), key(row["name"])))

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--terms-reviewed", action="store_true", required=True)
    parser.add_argument("--audit", action="store_true")
    args = parser.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)
    reader = Reader()
    start = time.monotonic()
    rows = []
    report = {}
    checked_urls = set()
    for base in (MODERN, WTR):
        counts = Counter()
        try:
            robot = reader.get(base + "/robots.txt", robots=True)
            if not re.search("(?im)^user-agent:", robot):
                raise ValueError("Unrecognized robots policy")
            reader.robots[urlsplit(base).netloc] = Robots(robot)
            if args.audit:
                continue
            urls = products(reader, base)
            listings = category_listings(reader) if base == MODERN else {}
            counts.update(sitemap=len(urls), listed=len(listings))
            for url in sorted(urls | listings.keys()):
                checked_urls.add(url)
                title, category, category_en = listings.get(url, ("", "", ""))
                if not title and NON_BEAN.search(key(unquote(urlsplit(url).path).replace("-", " "))):
                    counts["non-coffee"] += 1
                    continue
                html = reader.read(url)
                product = next((n for n in ProductPage(html).structured if n.get("@type") == "Product"), {})
                title = product.get("name") or title
                item, reason = parse_item(title, url, category, html, category_en)
                counts[reason or "included"] += 1
                if item:
                    rows.append(item)
        except (ValueError, OSError, KeyError, IndexError) as error:
            counts["stopped"] = str(error)
        report[base] = dict(counts)
    if args.audit:
        sample = random.Random(20261126).sample(json.loads(OUTPUT.read_text(encoding="utf8")), 20)
        audit = []
        for row in sample:
            html = reader.read(row["sourceUrl"], fresh=True)
            product = next((n for n in ProductPage(html).structured if n.get("@type") == "Product"), {})
            live, reason = parse_item(product.get("name", ""), row["sourceUrl"], row["roaster"], html)
            fields = ("name", "roaster", "origin", "region", "variety", "process", "roast", "roastedOn")
            differences = [f for f in fields if live and live.get(f) != row.get(f)]
            audit.append({"url": row["sourceUrl"], "name": row["name"], "differences": differences, "error": reason})
            print(row["name"], reason or differences, flush=True)
        (CACHE/"audit.json").write_text(json.dumps(audit, ensure_ascii=False), encoding="utf8")
    else:
        existing = json.loads(OUTPUT.read_text(encoding="utf8"))
        seen = {r["sourceUrl"] for r in rows}
        if any("stopped" in counts for counts in report.values()):
            for r in existing:
                if canonical(r["sourceUrl"]) not in (seen | checked_urls):
                    r.setdefault("sources", [{"site":urlsplit(r["sourceUrl"]).netloc,"url":r["sourceUrl"]}])
                    rows.append(r)
        catalog = merge(rows)
        if catalog:
            tmp = OUTPUT.with_suffix(".tmp")
            tmp.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",",":"))+"\n", encoding="utf8")
            tmp.replace(OUTPUT)
            (OUTPUT.parent / "catalog-info.json").write_text(json.dumps({
                "version": 1, "date": date.today().isoformat()
            }) + "\n", encoding="utf8")
        report["seconds"] = round(time.monotonic()-start)
        (CACHE/"report.json").write_text(json.dumps(report,ensure_ascii=False),encoding="utf8")
        print(report,flush=True)
    if reader.browser:
        reader.browser.stdin.close()
        reader.browser.wait()

if __name__ == "__main__":
    main()
