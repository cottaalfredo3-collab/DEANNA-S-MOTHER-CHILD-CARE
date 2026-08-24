import os
import tempfile
import unittest

from openpyxl import load_workbook

from qa_automation.excel_writer import write_excel
from qa_automation.models import Question


class ExcelWriterTests(unittest.TestCase):
    def test_write_excel_creates_summary_and_theme_sheets(self):
        questions = [
            Question("Priya Nair", "", "priya@example.com", "What time do you open?", "Email", None, "Schedule & Hours"),
            Question("Tomiwa Adekunle", "+1 555-1", "", "Any nut-free snacks?", "WhatsApp", None, "Feeding & Nutrition"),
            Question("Sara Blake", "", "sara@example.com", "Is there a waitlist?", "Email", None, "Enrollment & Fees"),
        ]

        with tempfile.TemporaryDirectory() as tmp:
            out_path = os.path.join(tmp, "out.xlsx")
            write_excel(questions, out_path)

            self.assertTrue(os.path.exists(out_path))

            wb = load_workbook(out_path)
            self.assertIn("Summary", wb.sheetnames)
            self.assertIn("Questions by Theme", wb.sheetnames)

            summary = wb["Summary"]
            self.assertEqual(summary["A1"].value, "Theme")
            values = [row[0].value for row in summary.iter_rows(min_row=2)]
            self.assertIn("Schedule & Hours", values)

            questions_sheet = wb["Questions by Theme"]
            cell_values = [
                cell.value
                for row in questions_sheet.iter_rows()
                for cell in row
                if cell.value is not None
            ]
            self.assertTrue(any("Enrollment & Fees" in str(v) for v in cell_values))
            self.assertIn("What time do you open?", cell_values)


if __name__ == "__main__":
    unittest.main()
