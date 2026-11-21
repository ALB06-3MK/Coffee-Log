import json
import unittest

from build_reference import Robots, collect, extract_bean, parse_recipe, roast_date


def product_page(product, details):
    return (
        '<script type="application/ld+json">' + json.dumps({"@type": "Product", **product}) + '</script>'
        '<div class="short-description">' + details + '</div>'
    )


class RobotsTests(unittest.TestCase):
    def test_wildcards_specificity_and_delay(self):
        rules = Robots("""User-agent: *
Allow: /
Disallow: /products/*/reviews
Allow: /products/*/reviews/new$
Disallow: /products?search=*
Crawl-delay: 2
""")
        self.assertTrue(rules.allows("https://example.org/products/beans"))
        self.assertFalse(rules.allows("https://example.org/products/beans/reviews"))
        self.assertTrue(rules.allows("https://example.org/products/beans/reviews/new"))
        self.assertFalse(rules.allows("https://example.org/products/beans/reviews/newer"))
        self.assertFalse(rules.allows("https://example.org/products?search=beans"))
        self.assertEqual(rules.delay, 2)

    def test_named_agent_takes_precedence(self):
        rules = Robots("User-agent: *\nAllow: /\nUser-agent: CoffeeLogReference\nDisallow: /\n")
        self.assertFalse(rules.allows("https://example.org/products/beans"))


class ProductTests(unittest.TestCase):
    def test_zid_title_and_labeled_details_produce_only_factual_fields(self):
        page = product_page(
            {"name": "Example Roaster | كولومبيا مثال | 250 جرام", "description": "Marketing text"},
            "<p>السلالة: كاتورا</p><p>المعالجة: مغسولة</p><p>التحميص: متوسط</p><p>الإيحاءات: شوكولاتة</p>",
        )
        self.assertEqual(extract_bean(page, "https://example.org/bean", "Category roaster"), {
            "roaster": "Example Roaster",
            "name": "مثال",
            "origin": "كولومبيا",
            "variety": "كاتورا",
            "process": "مغسولة",
            "roast": "medium",
            "sourceUrl": "https://example.org/bean",
        })

    def test_salla_brand_and_split_labels_in_public_product_html(self):
        page = product_page(
            {"name": "مثال ١ كيلو - قهوة | Example", "brand": {"name": "محمصة قهوة | Coffee"}},
            "<li><strong>المصدر:</strong>\n<strong>إثيوبيا</strong></li>"
            "<li>تاريخ التحميص: ٢١-١١-٢٠٢٦</li><li>المعالجة: مجففة</li>",
        )
        self.assertEqual(extract_bean(page, "https://example.org/bean"), {
            "roaster": "قهوة", "name": "مثال", "origin": "إثيوبيا", "process": "مجففة",
            "roastedOn": "2026-11-21", "sourceUrl": "https://example.org/bean",
        })

    def test_missing_origin_and_invalid_dates_do_not_create_facts(self):
        page = product_page({"name": "Example beans"}, "<p>التحميص: متوسط</p>")
        self.assertIsNone(extract_bean(page, "https://example.org/bean", "Example Roaster"))
        self.assertIsNone(roast_date("2026-02-29"))
        self.assertEqual(roast_date("29/02/2028"), "2028-02-29")

    def test_recipe_requires_a_method_heading_and_explicit_units(self):
        self.assertIsNone(parse_recipe(["التحضير: فلتر - اسبريسو", "الوزن: 250 g", "الماء: 300 ml"]))
        self.assertIsNone(parse_recipe(["وصفة الإسبريسو", "الوزن: 250 g"]))
        self.assertEqual(parse_recipe(["V60 recipe:", "Dose: 20 g", "Water: 300 ml", "Pours: 60 + 120 + 120 ml"]), {
            "method": "v60", "doseG": 20, "hotWaterMl": 300, "poursMl": [60, 120, 120],
        })
        self.assertEqual(parse_recipe(["وصفة إسبريسو", "جرعة البن: ١٨ غ", "الناتج: ٣٦ غ", "المدة: ٣٠ ث"]), {
            "method": "espresso", "doseG": 18, "yieldG": 36, "timeSec": 30,
        })

    def test_recipe_accepts_the_arabic_definite_article(self):
        self.assertEqual(parse_recipe(["وصفة الإسبريسو", "جرعة البن: 18 g", "الناتج: 36 g"]), {
            "method": "espresso", "doseG": 18, "yieldG": 36,
        })

    def test_recipe_accepts_arabic_decimal_grams(self):
        self.assertEqual(parse_recipe(["وصفة الإسبريسو", "جرعة البن: ١٨٫٥ غ", "الناتج: ٣٧ غ"]), {
            "method": "espresso", "doseG": 18.5, "yieldG": 37,
        })

    def test_collect_deduplicates_package_sizes(self):
        first = "https://example.org/first"
        second = "https://example.org/second"

        class Reader:
            def get(self, url, *, missing_ok):
                weight = "250 g" if url == first else "1 كيلو"
                return product_page({"name": f"Example | كولومبيا Example {weight}"}, "")

        results = collect(Reader(), [(first, "Example"), (second, "Example")], limit=2)
        self.assertEqual([bean["sourceUrl"] for bean in results], [first])
