"""Shared data structures."""

from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional


@dataclass
class Question:
    """A single client question collated from any source."""

    name: str
    phone: str
    email: str
    question: str
    source: str  # "Email" or "WhatsApp"
    received_at: Optional[datetime] = None
    theme: str = field(default="")
