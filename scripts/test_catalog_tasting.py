import unittest

from catalog_tasting import tasting_facts


class TastingFactsTest(unittest.TestCase):
    def test_complete_labeled_profile(self):
        facts = tasting_facts(["•إيحاءات الكوب: برقوق، سكر بني - عسل", "القوام: ممتلئ", "المعالجة: مجففة"])
        self.assertEqual(facts, {"tastingNotes": ["برقوق", "سكر بني", "عسل"], "body": "ممتلئ", "process": "مجففة"})

    def test_omit_missing_and_unlabeled(self):
        self.assertEqual(tasting_facts(["نقترح تجربة هذا المحصول مع الحليب", "القوام:", "إيحاءات: عسل المعالجة: مجففة"]), {})
