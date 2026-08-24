import unittest

from qa_automation.extractor import (
    extract_questions,
    find_email,
    find_phone,
    is_question,
)


class ExtractorTests(unittest.TestCase):
    def test_is_question_with_question_mark(self):
        self.assertTrue(is_question("What time do you open?"))

    def test_is_question_with_starter_word(self):
        self.assertTrue(is_question("Is there a waitlist"))

    def test_is_not_question(self):
        self.assertFalse(is_question("Thanks for the info"))

    def test_extract_multiple_questions(self):
        body = "Hi there. What time do you open? Also, is lunch included?"
        questions = extract_questions(body)
        self.assertEqual(len(questions), 2)
        self.assertIn("What time do you open?", questions)

    def test_extract_ignores_non_question_statements(self):
        questions = extract_questions("Thanks so much for the update!")
        self.assertEqual(questions, [])

    def test_find_phone(self):
        self.assertEqual(find_phone("Call me at +1 555-201-4488 anytime"), "+1 555-201-4488")

    def test_find_phone_none(self):
        self.assertEqual(find_phone("no phone here"), "")

    def test_find_email(self):
        self.assertEqual(find_email("reach me at jane@example.com thanks"), "jane@example.com")


if __name__ == "__main__":
    unittest.main()
