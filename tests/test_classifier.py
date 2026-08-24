import unittest

from qa_automation.classifier import classify


class ClassifierTests(unittest.TestCase):
    def test_enrollment(self):
        self.assertEqual(
            classify("Is there a waitlist for the infant room?"),
            "Enrollment & Fees",
        )

    def test_health(self):
        self.assertEqual(
            classify("Does my son need a vaccination record before he starts?"),
            "Health & Medical",
        )

    def test_feeding(self):
        self.assertEqual(
            classify("Does the snack menu include nuts? My son has a peanut allergy."),
            "Feeding & Nutrition",
        )

    def test_safety(self):
        self.assertEqual(
            classify("Who is authorized to do drop-off and pickup for my child?"),
            "Safety & Security",
        )

    def test_default_theme(self):
        self.assertEqual(classify("Just wanted to say hi!"), "General")


if __name__ == "__main__":
    unittest.main()
