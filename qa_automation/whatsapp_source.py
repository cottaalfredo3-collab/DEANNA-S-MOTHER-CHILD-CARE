"""Parse a WhatsApp group chat export (.txt) into Question records.

WhatsApp has no free API for reading group messages, so the practical
route for a small business is: open the group -> "Export chat" ->
"Without media" -> save the .txt file -> feed it to this parser.

Supports both common export line formats:
    Android: "MM/DD/YY, HH:MM AM - Sender Name: message text"
    iOS:     "[MM/DD/YY, HH:MM:SS AM] Sender Name: message text"
Multi-line messages (no timestamp prefix) are appended to the previous
message.
"""

import re
from datetime import datetime
from typing import List

from qa_automation.extractor import extract_questions, find_phone
from qa_automation.models import Question

_ANDROID_RE = re.compile(
    r"^(?P<date>\d{1,2}/\d{1,2}/\d{2,4}),\s*(?P<time>[\d:]+\s*[APMapm]{0,2})"
    r"\s*-\s*(?P<sender>[^:]+):\s*(?P<text>.*)$"
)
_IOS_RE = re.compile(
    r"^\[(?P<date>\d{1,2}/\d{1,2}/\d{2,4}),\s*(?P<time>[\d:]+\s*[APMapm]{0,2})\]"
    r"\s*(?P<sender>[^:]+):\s*(?P<text>.*)$"
)

_DATE_FORMATS = (
    "%m/%d/%y %I:%M %p",
    "%m/%d/%Y %I:%M %p",
    "%d/%m/%y %I:%M %p",
    "%d/%m/%Y %I:%M %p",
    "%m/%d/%y %H:%M",
    "%m/%d/%Y %H:%M",
    "%m/%d/%y %H:%M:%S",
    "%m/%d/%Y %H:%M:%S",
)

# System lines to ignore (joins, encryption notices, etc.).
_SYSTEM_MARKERS = (
    "Messages and calls are end-to-end encrypted",
    "created group",
    "added",
    "left",
    "changed the subject",
    "changed this group's icon",
    "security code changed",
)


def _parse_timestamp(date_str: str, time_str: str):
    combined = f"{date_str} {time_str}".strip()
    for fmt in _DATE_FORMATS:
        try:
            return datetime.strptime(combined, fmt)
        except ValueError:
            continue
    return None


def _is_system_line(text: str) -> bool:
    return any(marker in text for marker in _SYSTEM_MARKERS)


def parse_whatsapp_export(path: str) -> List[Question]:
    """Read a WhatsApp .txt export and return one Question per question
    found in each participant's messages.
    """
    with open(path, "r", encoding="utf-8") as f:
        lines = f.read().splitlines()

    messages = []  # list of dicts: sender, text, timestamp
    for raw_line in lines:
        line = raw_line.strip("﻿‎‏ ")
        if not line:
            continue

        match = _ANDROID_RE.match(line) or _IOS_RE.match(line)
        if match:
            sender = match.group("sender").strip()
            text = match.group("text").strip()
            timestamp = _parse_timestamp(match.group("date"), match.group("time"))
            if _is_system_line(text) or _is_system_line(line):
                continue
            messages.append({"sender": sender, "text": text, "timestamp": timestamp})
        elif messages:
            # Continuation of the previous message (no timestamp prefix).
            messages[-1]["text"] += " " + line

    questions: List[Question] = []
    for msg in messages:
        sender = msg["sender"]
        text = msg["text"]
        if not text or text == "<Media omitted>":
            continue

        phone = sender if find_phone(sender) else find_phone(text)
        name = "Unknown" if find_phone(sender) and sender == phone else sender

        for q in extract_questions(text):
            questions.append(
                Question(
                    name=name,
                    phone=phone,
                    email="",
                    question=q,
                    source="WhatsApp",
                    received_at=msg["timestamp"],
                )
            )

    return questions
