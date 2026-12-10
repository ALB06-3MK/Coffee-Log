import unittest

from catalog_tasting import tasting_facts
from crawl_catalog import category_english


class TastingFactsTest(unittest.TestCase):
    def test_complete_labeled_profile(self):
        facts = tasting_facts(["•إيحاءات الكوب: برقوق، سكر بني - عسل", "القوام: ممتلئ", "المعالجة: مجففة"])
        self.assertEqual(facts, {"tastingNotes": ["برقوق", "سكر بني", "عسل"], "body": "ممتلئ", "process": "مجففة"})

    def test_omit_missing_and_unlabeled(self):
        self.assertEqual(tasting_facts(["نقترح تجربة هذا المحصول مع الحليب", "القوام:", "إيحاءات: عسل المعالجة: مجففة"]), {})

    def test_strip_emoji_from_piped_notes(self):
        facts = tasting_facts(["الإيحاءات: بطيخ 🍉 | علكة 🍬 | سكر 🍭", "السلالة: كورومي"])
        self.assertEqual(facts, {"tastingNotes": ["بطيخ", "علكة", "سكر"], "variety": "كورومي"})


class CategoryEnglishTest(unittest.TestCase):
    def test_english_comes_only_from_the_store(self):
        base = "https://modernsupply.com.sa/categories/"
        self.assertEqual(category_english(base + "337795/coffee-coffee-beans-arriyadh-roaster", "محمصة الرياض"), "Arriyadh")
        self.assertEqual(category_english(base + "337826/black-knight-roastery", "محمصة بلاك نايت"), "Black Knight")
        self.assertEqual(category_english(base + "337823/brew92", "محمصة برو 92"), "Brew92")
        self.assertEqual(category_english(base + "1806033/محمصة-shao", "محمصة SHAO"), "SHAO")
        self.assertEqual(category_english(base + "1037575/محمصة-اش", "محمصة اش"), "")


if __name__ == "__main__":
    unittest.main()
