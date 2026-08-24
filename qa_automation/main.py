"""CLI entry point: collect, classify, and export client questions.

Usage:
    python -m qa_automation.main --whatsapp path/to/chat_export.txt
    python -m qa_automation.main --email
    python -m qa_automation.main --whatsapp chat.txt --email --out questions.xlsx
"""

import argparse
import sys
from typing import List

from qa_automation.classifier import classify
from qa_automation.excel_writer import write_excel
from qa_automation.models import Question


def collect(whatsapp_paths: List[str], use_email: bool) -> List[Question]:
    questions: List[Question] = []

    for path in whatsapp_paths:
        from qa_automation.whatsapp_source import parse_whatsapp_export

        questions.extend(parse_whatsapp_export(path))

    if use_email:
        from qa_automation.email_source import fetch_email_questions

        questions.extend(fetch_email_questions())

    for q in questions:
        q.theme = classify(q.question)

    return questions


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--whatsapp",
        action="append",
        default=[],
        metavar="FILE",
        help="Path to a WhatsApp chat export .txt file (repeatable).",
    )
    parser.add_argument(
        "--email",
        action="store_true",
        help="Also fetch unread questions from the configured mailbox.",
    )
    parser.add_argument(
        "--out",
        default="collated_questions.xlsx",
        help="Output Excel file path (default: collated_questions.xlsx).",
    )
    args = parser.parse_args(argv)

    if not args.whatsapp and not args.email:
        parser.error("Provide at least one of --whatsapp FILE or --email")

    questions = collect(args.whatsapp, args.email)

    if not questions:
        print("No questions found.")
        return 0

    write_excel(questions, args.out)
    print(f"Collated {len(questions)} question(s) -> {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
