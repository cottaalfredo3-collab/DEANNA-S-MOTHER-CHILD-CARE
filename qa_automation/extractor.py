"""Extract questions and contact details from raw message text."""

import re
from typing import List, Optional

from qa_automation.config import EMAIL_RE, PHONE_RE, QUESTION_STARTERS


def find_phone(text: str) -> str:
    """Return the first plausible phone number found in text, or ''."""
    for match in PHONE_RE.finditer(text):
        candidate = match.group(0)
        digits = re.sub(r"\D", "", candidate)
        # Require enough digits to be a real phone number; skip stray
        # dates/prices that happen to match the loose pattern.
        if 7 <= len(digits) <= 15:
            return candidate.strip()
    return ""


def find_email(text: str) -> str:
    match = EMAIL_RE.search(text)
    return match.group(0) if match else ""


def split_into_sentences(text: str) -> List[str]:
    """Naive sentence splitter good enough for short client messages."""
    text = text.replace("\n", " ")
    parts = re.split(r"(?<=[.?!])\s+", text)
    return [p.strip() for p in parts if p.strip()]


def is_question(sentence: str) -> bool:
    if sentence.endswith("?"):
        return True
    lowered = sentence.lower().strip()
    return any(
        lowered.startswith(starter + " ") for starter in QUESTION_STARTERS
    )


def extract_questions(body: str) -> List[str]:
    """Pull out every question-like sentence from a message body.

    Only sentences that actually look like questions (end in '?' or open
    with an interrogative word) are returned. This deliberately drops
    plain statements/greetings ("Thanks!", "Sounds good") rather than
    misclassifying them as questions, which matters most for the
    WhatsApp source where most messages aren't questions at all.
    """
    sentences = split_into_sentences(body)
    return [s for s in sentences if is_question(s)]


def clean_name(raw_name: Optional[str]) -> str:
    if not raw_name:
        return "Unknown"
    name = raw_name.strip().strip("\"'")
    # Strip a bracketed/parenthetical email left over from headers like
    # "Jane Doe <jane@example.com>".
    name = re.sub(r"[<(].*?[>)]", "", name).strip()
    return name or "Unknown"
