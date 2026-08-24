"""Fetch client questions from an IMAP mailbox.

Works with Gmail (use an App Password, not the account password) and any
standard IMAP provider. Configure via environment variables — see
.env.example.
"""

import email
import imaplib
import os
from datetime import datetime
from email.header import decode_header
from email.utils import parseaddr, parsedate_to_datetime
from typing import List

from qa_automation.extractor import (
    clean_name,
    extract_questions,
    find_phone,
)
from qa_automation.models import Question


def _decode(value: str) -> str:
    if not value:
        return ""
    parts = decode_header(value)
    decoded = ""
    for text, charset in parts:
        if isinstance(text, bytes):
            decoded += text.decode(charset or "utf-8", errors="replace")
        else:
            decoded += text
    return decoded


def _get_body(msg: email.message.Message) -> str:
    if msg.is_multipart():
        for part in msg.walk():
            content_type = part.get_content_type()
            disposition = str(part.get("Content-Disposition") or "")
            if content_type == "text/plain" and "attachment" not in disposition:
                charset = part.get_content_charset() or "utf-8"
                payload = part.get_payload(decode=True) or b""
                return payload.decode(charset, errors="replace")
        return ""
    charset = msg.get_content_charset() or "utf-8"
    payload = msg.get_payload(decode=True) or b""
    return payload.decode(charset, errors="replace")


def fetch_email_questions(
    host: str = None,
    user: str = None,
    password: str = None,
    folder: str = None,
    mark_as_read: bool = False,
) -> List[Question]:
    """Connect over IMAP and return one Question per question sentence
    found in unread client emails.
    """
    host = host or os.environ.get("EMAIL_HOST", "imap.gmail.com")
    user = user or os.environ.get("EMAIL_USER")
    password = password or os.environ.get("EMAIL_PASSWORD")
    folder = folder or os.environ.get("EMAIL_FOLDER", "INBOX")

    if not user or not password:
        raise RuntimeError(
            "EMAIL_USER and EMAIL_PASSWORD must be set (see .env.example)"
        )

    questions: List[Question] = []
    with imaplib.IMAP4_SSL(host) as imap:
        imap.login(user, password)
        imap.select(folder)

        status, data = imap.search(None, "UNSEEN")
        if status != "OK":
            return questions

        for uid in data[0].split():
            fetch_mode = "(RFC822)" if mark_as_read else "(BODY.PEEK[])"
            status, msg_data = imap.fetch(uid, fetch_mode)
            if status != "OK" or not msg_data or not msg_data[0]:
                continue
            raw = msg_data[0][1]
            msg = email.message_from_bytes(raw)

            from_header = _decode(msg.get("From", ""))
            display_name, sender_email = parseaddr(from_header)
            display_name = clean_name(_decode(display_name) or sender_email)

            body = _get_body(msg)
            phone = find_phone(body)

            received_at = None
            date_header = msg.get("Date")
            if date_header:
                try:
                    received_at = parsedate_to_datetime(date_header)
                except (TypeError, ValueError):
                    received_at = None

            for q in extract_questions(body):
                questions.append(
                    Question(
                        name=display_name,
                        phone=phone,
                        email=sender_email,
                        question=q,
                        source="Email",
                        received_at=received_at,
                    )
                )

    return questions
