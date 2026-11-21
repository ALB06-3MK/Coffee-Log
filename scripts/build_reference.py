"""Refresh Coffee Log's static catalog from reviewed public pages."""

import argparse
from datetime import date
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
import tempfile
from time import monotonic, sleep
import unicodedata
from urllib.error import HTTPError, URLError
from urllib.parse import quote, unquote, urljoin, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from xml.etree import ElementTree


USER_AGENT_TOKEN = "CoffeeLogReference"
USER_AGENT = USER_AGENT_TOKEN + "/1.0 (offline factual coffee catalog builder)"
MODERN = "https://modernsupply.com.sa"
WTR = "https://wtr.sa"
# These roasters are listed under محاصيل القهوة المختصة in the store navigation.
MODERN_CATEGORIES = (
    ("/categories/337795/coffee-coffee-beans-arriyadh-roaster", "الرياض"),
    ("/categories/337794/coffee-coffee-beans-andes-roasters", "انديز"),
    ("/categories/1037575/محمصة-اش", "اش"),
)
HOSTS = {urlsplit(MODERN).netloc, urlsplit(WTR).netloc}
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "reference-beans.json"
MAX_RESPONSE_BYTES = 5_000_000


def clean(text):
    return " ".join(text.replace("\ufeff", "").split()).strip(" .،")


def normalized(text):
    return "".join(
        char for char in unicodedata.normalize("NFKD", text.casefold())
        if unicodedata.category(char) != "Mn" and char != "ـ"
    )


def numbers(text):
    return re.sub(r"\d", lambda match: str(unicodedata.decimal(match[0])), text)


class Robots:
    """Match the named crawler group, or the wildcard group when absent."""

    def __init__(self, document):
        agents = []
        groups = []
        directives = []
        for line in document.splitlines():
            key, _, value = line.partition("#")[0].partition(":")
            key, value = key.strip().lower(), value.strip()
            if key == "user-agent":
                if directives:
                    groups.append((agents, directives))
                    agents, directives = [], []
                agents.append(value.lower())
            elif agents and key in {"allow", "disallow", "crawl-delay"}:
                directives.append((key, value))
        groups.append((agents, directives))
        for agent in (USER_AGENT_TOKEN.lower(), "*"):
            matching = [rules for names, rules in groups if agent in names]
            if matching:
                break
        self.rules = []
        self.delay = 1.0
        for key, value in (rule for group in matching for rule in group):
            if key == "crawl-delay" and re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", value):
                self.delay = max(self.delay, float(value))
            if key in {"allow", "disallow"} and value:
                path = unquote(value)
                anchored = path.endswith("$")
                if anchored:
                    path = path[:-1]
                pattern = ".*".join(re.escape(part) for part in path.split("*"))
                self.rules.append((re.compile(pattern + ("$" if anchored else "")), len(path), key == "allow"))

    def allows(self, url):
        parts = urlsplit(url)
        target = unquote(parts.path or "/")
        if parts.query:
            target += "?" + unquote(parts.query)
        strongest = max(
            ((length, allow) for pattern, length, allow in self.rules if pattern.match(target)),
            default=(0, True),
        )
        return strongest[1]


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, msg, headers, new_url):
        return None


class StoreReader:
    def __init__(self):
        self.opener = build_opener(NoRedirect())
        self.robots = {}
        self.last_request = None

    def read_robots(self):
        for base in (MODERN, WTR):
            robots_url = base + "/robots.txt"
            document = self.get(robots_url, robots=True)
            if not re.search(r"^\s*user-agent\s*:", document, re.IGNORECASE | re.MULTILINE):
                raise ValueError(f"Could not verify robots directives at {robots_url}")
            self.robots[urlsplit(base).netloc] = Robots(document)

    def get(self, url, *, robots=False, missing_ok=False):
        original_host = urlsplit(url).netloc
        for _ in range(4):
            parts = urlsplit(url)
            if parts.scheme != "https" or parts.netloc not in HOSTS or parts.netloc != original_host:
                raise ValueError(f"Refusing URL outside the requested store: {url}")
            if not robots and not self.robots[parts.netloc].allows(url):
                raise ValueError(f"robots.txt disallows {url}")
            # Apply spacing to every request, including policy requests and redirects.
            delay = max((policy.delay for policy in self.robots.values()), default=1.0)
            if self.last_request is not None:
                sleep(max(0, self.last_request + delay - monotonic()))
            self.last_request = monotonic()
            request_url = urlunsplit((
                "https", parts.netloc, quote(parts.path, safe="/%:@!$&'()*+,;=-._~"),
                quote(parts.query, safe="%=&"), "",
            ))
            request = Request(request_url, headers={"User-Agent": USER_AGENT})
            try:
                with self.opener.open(request, timeout=20) as response:
                    body = response.read(MAX_RESPONSE_BYTES + 1)
                    if len(body) > MAX_RESPONSE_BYTES:
                        raise ValueError(f"Response too large at {url}")
                    return body.decode("utf-8-sig")
            except HTTPError as error:
                location = error.headers.get("Location")
                if error.code in {301, 302, 303, 307, 308} and location:
                    url = urljoin(url, location)
                    continue
                if missing_ok and error.code in {404, 410}:
                    return None
                raise ValueError(f"Store returned HTTP {error.code} for {url}; stopping the refresh.") from error
        raise ValueError(f"Too many redirects for {url}")


def json_nodes(value):
    if isinstance(value, list):
        for item in value:
            yield from json_nodes(item)
    elif isinstance(value, dict):
        yield value
        yield from json_nodes(value.get("@graph"))


class ProductPage(HTMLParser):
    """Read structured data and visible text from the product detail sections."""

    BLOCKS = {"div", "li", "p", "br", "ul", "ol", "dd", "dt", "tr", "h1", "h2", "h3", "h4"}
    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
            "param", "source", "track", "wbr"}
    DETAIL_CLASSES = {"short-description", "more-info-tabs__content", "product-entry__sub-title"}

    def __init__(self, html):
        super().__init__()
        self.stack = []
        self.structured = []
        self.text = []
        self.script = None
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.script = []
        detail = self.stack[-1][1] if self.stack else False
        detail = detail or attrs.get("id") == "faq-text-description" or bool(
            self.DETAIL_CLASSES.intersection((attrs.get("class") or "").split())
        )
        visible = (not self.stack or self.stack[-1][2]) and tag not in {"script", "style", "template", "noscript"}
        if detail and visible and tag in self.BLOCKS:
            self.text.append("\n")
        if tag not in self.VOID:
            self.stack.append((tag, detail, visible))

    def handle_endtag(self, tag):
        if tag == "script" and self.script is not None:
            try:
                self.structured.extend(json_nodes(json.loads("".join(self.script))))
            except json.JSONDecodeError:
                pass
            self.script = None
        for index in range(len(self.stack) - 1, -1, -1):
            opened, detail, visible = self.stack[index]
            if opened == tag:
                if detail and visible and tag in self.BLOCKS:
                    self.text.append("\n")
                del self.stack[index:]
                break

    def handle_data(self, data):
        if self.script is not None:
            self.script.append(data)
        if self.stack and self.stack[-1][1] and self.stack[-1][2]:
            self.text.append(re.sub(r"\s+", " ", data))

    def lines(self):
        return [line for raw in "".join(self.text).splitlines() if (line := clean(raw))]


ORIGINS = (
    "كولومبيا", "إثيوبيا", "البرازيل", "كوستاريكا", "كوستا ريكا", "كينيا", "السلفادور",
    "إندونيسيا", "غواتيمالا", "هندوراس", "اليمن", "رواندا", "بوروندي", "بيرو", "بنما",
)
FACT_LABELS = {
    "origin": ("مصدر البن", "المصدر", "بلد المنشأ", "المنشأ", "البلد", "الدولة", "origin", "country of origin"),
    "variety": ("السلالة", "نوع السلالة", "الصنف", "variety", "cultivar"),
    "process": ("المعالجة", "طريقة المعالجة", "process", "processing"),
    "roast": ("التحميص", "لتحميص", "درجة التحميص", "roast", "roast level"),
    "roastedOn": ("تاريخ التحميص", "roast date", "roasted on"),
}
FACT_KEYS = {normalized(label): key for key, labels in FACT_LABELS.items() for label in labels}
ROASTS = {
    "light": ("light", "فاتح", "فاتحة", "خفيف", "خفيفة"),
    "medium": ("medium", "متوسط", "متوسطة"),
    "dark": ("dark", "داكن", "داكنة", "غامق", "غامقة"),
}
ROAST_VALUES = {normalized(label): key for key, labels in ROASTS.items() for label in labels}
WEIGHT_SUFFIX = re.compile(
    r"(?:\s*\|\s*|\s+)\d+(?:[.,]\d+)?\s*(?:g|kg|غ|جم|جرام|غرام|كجم|كيلو(?:\s*جرام)?)\s*$",
    re.IGNORECASE,
)
RECIPE_HEADER = re.compile(
    r"(?:(?:وصفة(?: التحضير)?|recipe)\s*[:：-]?\s*(v\s*60|espresso|(?:ال)?[إا]سبريسو)"
    r"|(v\s*60|espresso)\s+recipe)\s*[:：]?",
    re.IGNORECASE,
)
METHODS = {"v60": "v60", "espresso": "espresso", "اسبريسو": "espresso"}
GRAMS = r"(?:g|grams?|غ|جم|جرام|غرام)"
ML = r"(?:ml|مل|مليلتر)"
RECIPE_MEASURES = {
    "doseG": (("dose", "coffee", "جرعة البن", "الجرعة", "البن"), GRAMS),
    "yieldG": (("yield", "الناتج", "وزن الناتج"), GRAMS),
    "hotWaterMl": (("water", "hot water", "الماء", "الماء الساخن", "كمية الماء"), ML),
    "iceG": (("ice", "الثلج"), GRAMS),
    "temperatureC": (("temperature", "water temperature", "حرارة الماء", "درجة الحرارة"), r"(?:°\s*)?(?:c|م)"),
    "timeSec": (("time", "total time", "الوقت", "المدة", "وقت التحضير"), r"(?:s|sec|seconds?|ث|ثانية)"),
}
RECIPE_KEYS = {
    normalized(label): (key, unit)
    for key, (labels, unit) in RECIPE_MEASURES.items() for label in labels
}


def split_label(line):
    parts = re.split(r"\s*[:：]\s*", line, maxsplit=1)
    return (normalized(parts[0]), parts[1]) if len(parts) == 2 else ("", "")


def roast_date(value):
    parts = re.fullmatch(r"(\d{1,4})[-/](\d{1,2})[-/](\d{1,4})", numbers(value))
    if not parts:
        return None
    first, month, last = parts.groups()
    if len(first) == 4:
        year, day = first, last
    elif len(last) == 4:
        year, day = last, first
    else:
        return None
    try:
        return date(int(year), int(month), int(day)).isoformat()
    except ValueError:
        return None


def product_facts(lines):
    facts = {}
    for line in lines:
        label, value = split_label(line)
        key = FACT_KEYS.get(label)
        value = clean(value)
        if not key or not value or len(value) > 100 or ":" in value or "：" in value:
            continue
        if key == "roast":
            value = ROAST_VALUES.get(normalized(value))
        elif key == "roastedOn":
            value = roast_date(value)
        if value:
            facts.setdefault(key, value)
    return facts


def parse_recipe(lines):
    """Keep only labeled measurements in an explicit, single-method recipe."""
    recipe = None
    for line in lines:
        header = RECIPE_HEADER.fullmatch(line)
        if header:
            if recipe and len(recipe) > 1:
                return recipe
            method = normalized(header[1] or header[2]).replace(" ", "")
            recipe = {"method": METHODS[method.removeprefix("ال")]}
            continue
        if recipe is None:
            continue
        label, value = split_label(line)
        if label in {"pours", "الصبات"} and recipe["method"] == "v60":
            match = re.fullmatch(r"(\d+(?:\s*\+\s*\d+){0,7})\s*" + ML, numbers(value), re.IGNORECASE)
            if match:
                pours = [int(amount) for amount in match[1].split("+")]
                if all(pours):
                    recipe["poursMl"] = pours
            continue
        measure = RECIPE_KEYS.get(label)
        if not measure:
            if len(recipe) > 1:
                return recipe
            recipe = None
            continue
        key, unit = measure
        match = re.fullmatch(r"(\d+(?:[.,٫]\d+)?)\s*" + unit, numbers(value), re.IGNORECASE)
        if match:
            amount = float(match[1].replace(",", ".").replace("٫", "."))
            if 0 < amount < float("inf"):
                recipe[key] = amount
    return recipe if recipe and len(recipe) > 1 else None


def leading_origin(name):
    for origin in ORIGINS:
        match = re.match(r"^" + re.escape(normalized(origin)) + r"(?:$|[\s/–-])", normalized(name))
        if match:
            return origin
    return None


def extract_bean(html, source_url, category_roaster=None):
    page = ProductPage(html)
    product = next((node for node in page.structured if node.get("@type") == "Product"), None)
    if not product or not isinstance(product.get("name"), str):
        return None
    name = clean(WEIGHT_SUFFIX.sub("", numbers(product["name"])))
    if category_roaster:
        roaster, separator, suffix = name.partition("|")
        roaster, name = (clean(roaster), clean(suffix)) if separator else (category_roaster, name)
    else:
        brand = product.get("brand")
        if not isinstance(brand, dict) or not isinstance(brand.get("name"), str):
            return None
        roaster = clean(brand["name"].split("|", 1)[0]).removeprefix("محمصة ")
        name = clean(name.split("|", 1)[0])
        before, separator, after = name.rpartition(" - ")
        if separator and normalized(after) == normalized(roaster):
            name = before
    name = clean(WEIGHT_SUFFIX.sub("", name))
    lines = page.lines()
    facts = product_facts(lines)
    origin_prefix = leading_origin(name)
    if origin_prefix:
        facts.setdefault("origin", origin_prefix)
        name = name[len(origin_prefix):].lstrip(" /–-") or name
    if not roaster or not name or not facts.get("origin"):
        return None
    record = {"roaster": roaster, "name": name, **facts, "sourceUrl": source_url}
    recipe = parse_recipe(lines)
    if recipe:
        record["recipe"] = recipe
    return record


def store_path(url, base, pattern):
    parts = urlsplit(url)
    return (
        parts.scheme == "https" and parts.netloc == urlsplit(base).netloc
        and not parts.query and not parts.fragment and re.fullmatch(pattern, unquote(parts.path))
    )


def modern_products(reader):
    categories = []
    for path, roaster in MODERN_CATEGORIES:
        page = ProductPage(reader.get(MODERN + path))
        listings = next((node for node in page.structured if node.get("@type") == "ItemList"), {})
        categories.append(
            [(item["url"], roaster) for item in listings.get("itemListElement", [])
             if isinstance(item, dict) and isinstance(item.get("url"), str)
             and store_path(item["url"], MODERN, r"/products/[^/]+")]
        )
    for row in range(max(map(len, categories), default=0)):
        for items in categories:
            if row < len(items):
                yield items[row]


def sitemap_links(contents, tag):
    root = ElementTree.fromstring(contents)
    return [node.text.strip() for node in root.findall("./{*}" + tag + "/{*}loc") if node.text]


def wtr_products(reader):
    index = reader.get(WTR + "/ar/sitemap.xml")
    for sitemap in sitemap_links(index, "sitemap"):
        if not store_path(sitemap, WTR, r"/ar/sitemap-[0-9]+\.xml"):
            continue
        for url in sitemap_links(reader.get(sitemap), "url"):
            if store_path(url, WTR, r"/ar/[^/]+/p[0-9]+"):
                slug = unquote(urlsplit(url).path).split("/")[2]
                if leading_origin(slug.replace("-", " ")):
                    yield url, None


def collect(reader, products, limit):
    records = {}
    seen = set()
    for url, roaster in products:
        parts = urlsplit(url)
        canonical = urlunsplit((parts.scheme, parts.netloc, quote(unquote(parts.path)), "", ""))
        if canonical in seen:
            continue
        seen.add(canonical)
        html = reader.get(url, missing_ok=True)
        item = extract_bean(html, canonical, roaster) if html else None
        if item:
            identity = tuple(normalized(item.get(field, "")) for field in (
                "roaster", "name", "origin", "variety", "process", "roast",
            ))
            previous = records.get(identity)
            if not previous or ("recipe" in item and "recipe" not in previous):
                records[identity] = item
        if len(records) == limit or len(seen) >= 3 * limit:
            break
    return list(records.values())


def main():
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(errors="backslashreplace")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--terms-reviewed", action="store_true",
                        help="Confirm both stores' current terms and WTR agent guide were reviewed")
    parser.add_argument("--limit-per-store", type=int, default=12, help="Maximum reference beans per store (default: 12)")
    args = parser.parse_args()
    if not args.terms_reviewed:
        parser.error("read the linked store policies in docs/reference-data.md, then use --terms-reviewed")
    if args.limit_per_store < 1:
        parser.error("--limit-per-store must be positive")

    reader = StoreReader()
    try:
        reader.read_robots()
        modern = collect(reader, modern_products(reader), args.limit_per_store)
        wtr = collect(reader, wtr_products(reader), args.limit_per_store)
        if not modern or not wtr:
            raise ValueError("A store returned no complete reference beans; check the public listing format.")
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=OUTPUT.parent, delete=False) as output:
            temporary = Path(output.name)
            try:
                json.dump(modern + wtr, output, ensure_ascii=False, indent=2)
                output.write("\n")
                output.close()
                temporary.replace(OUTPUT)
            finally:
                temporary.unlink(missing_ok=True)
    except (ValueError, OSError, URLError, ElementTree.ParseError) as error:
        parser.exit(1, f"{error}\nThe existing reference catalog has been retained.\n")
    print(f"Wrote {len(modern)} Modern Supply and {len(wtr)} WTR reference beans to public/{OUTPUT.name}.")


if __name__ == "__main__":
    main()
