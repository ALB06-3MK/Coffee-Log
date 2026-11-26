import unittest
from crawl_catalog import key, parse_item, merge


class CatalogTests(unittest.TestCase):
    def test_name_and_weight(self):
        bean, _ = parse_item("محمصة ليل | إثيوبيا زهرة ٢٥٠ جم", "https://modernsupply.com.sa/products/one", "ليل")
        self.assertEqual((bean["name"], bean["roaster"], bean["weightsG"]), ("زهرة", "ليل", [250]))
        self.assertEqual(key("إِثيوبيا"), key("اثيوبيا"))
        self.assertEqual(key("نَدى زهرة"), key("ندي زهره"))

    def test_accessories_excluded_even_in_roaster_category(self):
        row, reason = parse_item("ليل | كبسولات قهوة", "https://modernsupply.com.sa/products/two", "ليل")
        self.assertIsNone(row)
        self.assertEqual(reason, "non-coffee")

    def test_merge_keeps_two_sources_and_sizes(self):
        first, _ = parse_item("ليل | كينيا قمر 250 g", "https://modernsupply.com.sa/products/test", "ليل")
        second, _ = parse_item("كينيا قمر 1 kg", "https://wtr.sa/ar/example/p123", "ليل")
        merged, = merge([first, second])
        self.assertEqual(merged["weightsG"], [250, 1000])
        self.assertEqual(len(merged["sources"]), 2)

    def test_distinct_processes_stay_separate(self):
        item, _ = parse_item("ليل | كينيا قمر", "https://modernsupply.com.sa/products/one", "ليل")
        self.assertEqual(len(merge([{**item, "process": "washed"}, {**item, "process": "natural"}])), 2)
