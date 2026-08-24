import os
import unittest

from qa_automation.whatsapp_source import parse_whatsapp_export

FIXTURE = os.path.join(os.path.dirname(__file__), "fixtures", "sample_whatsapp_export.txt")


class WhatsAppSourceTests(unittest.TestCase):
    def test_parses_questions_and_skips_non_questions(self):
        questions = parse_whatsapp_export(FIXTURE)
        texts = [q.question for q in questions]

        self.assertTrue(any("open on Saturdays" in t for t in texts))
        self.assertTrue(any("waitlist" in t for t in texts))
        self.assertTrue(any("peanut allergy" in t or "nuts" in t for t in texts))
        self.assertTrue(any("cameras in the nap room" in t for t in texts))
        # "Thanks for the info!" is not a question and should be skipped.
        self.assertFalse(any("Thanks for the info" in t for t in texts))

    def test_multiline_message_joined_before_extraction(self):
        # The continuation line ("It's for my daughter...") has no
        # timestamp prefix and must be appended to the prior message
        # before question extraction runs, so the phone/name still
        # resolve correctly even though that sentence isn't itself a
        # question.
        questions = parse_whatsapp_export(FIXTURE)
        waitlist_q = next(q for q in questions if "waitlist" in q.question)
        self.assertEqual(waitlist_q.phone, "+1 555-201-4488")

    def test_named_sender_has_no_phone(self):
        questions = parse_whatsapp_export(FIXTURE)
        priya_q = next(q for q in questions if "Saturdays" in q.question)
        self.assertEqual(priya_q.name, "Priya Nair")
        self.assertEqual(priya_q.phone, "")


if __name__ == "__main__":
    unittest.main()
