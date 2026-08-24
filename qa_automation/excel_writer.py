"""Write collated questions to a themed Excel workbook."""

from collections import Counter, defaultdict
from typing import List

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

from qa_automation.models import Question

HEADER_FILL = PatternFill(start_color="2F5233", end_color="2F5233", fill_type="solid")
HEADER_FONT = Font(color="FFFFFF", bold=True)
THEME_FILL = PatternFill(start_color="D9E4D3", end_color="D9E4D3", fill_type="solid")
THEME_FONT = Font(bold=True, size=12)

COLUMNS = ["Name", "Phone", "Email", "Question", "Source", "Date Received"]


def _autosize(ws, widths):
    for idx, width in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = width


def _write_questions_sheet(ws, questions: List[Question]):
    ws.title = "Questions by Theme"

    by_theme = defaultdict(list)
    for q in questions:
        by_theme[q.theme].append(q)

    row = 1
    for theme in sorted(by_theme.keys()):
        theme_questions = by_theme[theme]

        ws.cell(row=row, column=1, value=f"{theme}  ({len(theme_questions)})")
        ws.cell(row=row, column=1).fill = THEME_FILL
        ws.cell(row=row, column=1).font = THEME_FONT
        ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=len(COLUMNS))
        row += 1

        for col, header in enumerate(COLUMNS, start=1):
            cell = ws.cell(row=row, column=col, value=header)
            cell.fill = HEADER_FILL
            cell.font = HEADER_FONT
        row += 1

        def _sort_key(q):
            return q.received_at.isoformat() if q.received_at else ""

        for q in sorted(theme_questions, key=_sort_key):
            date_str = q.received_at.strftime("%Y-%m-%d %H:%M") if q.received_at else ""
            values = [q.name, q.phone, q.email, q.question, q.source, date_str]
            for col, value in enumerate(values, start=1):
                cell = ws.cell(row=row, column=col, value=value)
                cell.alignment = Alignment(wrap_text=True, vertical="top")
            row += 1

        row += 1  # blank spacer row between theme blocks

    _autosize(ws, [20, 16, 26, 60, 10, 16])
    ws.freeze_panes = "A1"


def _write_summary_sheet(ws, questions: List[Question]):
    ws.title = "Summary"
    counts = Counter(q.theme for q in questions)

    ws.cell(row=1, column=1, value="Theme").font = HEADER_FONT
    ws.cell(row=1, column=1).fill = HEADER_FILL
    ws.cell(row=1, column=2, value="Question Count").font = HEADER_FONT
    ws.cell(row=1, column=2).fill = HEADER_FILL

    row = 2
    for theme, count in sorted(counts.items(), key=lambda kv: -kv[1]):
        ws.cell(row=row, column=1, value=theme)
        ws.cell(row=row, column=2, value=count)
        row += 1

    ws.cell(row=row + 1, column=1, value="Total").font = Font(bold=True)
    ws.cell(row=row + 1, column=2, value=len(questions)).font = Font(bold=True)

    _autosize(ws, [26, 16])


def write_excel(questions: List[Question], output_path: str) -> str:
    """Write `questions` to `output_path`, grouped by theme.

    Returns the output path for convenience.
    """
    wb = Workbook()
    _write_summary_sheet(wb.active, questions)
    questions_ws = wb.create_sheet()
    _write_questions_sheet(questions_ws, questions)
    wb.move_sheet(questions_ws.title, offset=-1)  # put Questions sheet first
    wb.active = 0

    wb.save(output_path)
    return output_path
