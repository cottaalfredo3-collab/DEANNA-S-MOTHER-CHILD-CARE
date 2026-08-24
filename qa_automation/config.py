"""Configuration: themes, keywords, and extraction patterns.

Edit THEME_KEYWORDS to tune how questions get bucketed. Order matters
only in that the theme with the most keyword hits wins; ties fall
back to the first matching theme in this dict.
"""

import re

# Theme -> keywords/phrases (case-insensitive) that indicate that theme.
THEME_KEYWORDS = {
    "Enrollment & Fees": [
        "enroll", "enrolment", "enrollment", "registration", "register",
        "tuition", "fee", "fees", "cost", "price", "payment", "deposit",
        "waitlist", "wait list", "spot", "vacancy", "availability",
    ],
    "Health & Medical": [
        "sick", "illness", "fever", "medication", "medicine", "allergy",
        "allergies", "vaccine", "vaccination", "immunization", "doctor",
        "injury", "health", "covid", "temperature", "rash",
    ],
    "Feeding & Nutrition": [
        "feed", "feeding", "meal", "meals", "snack", "formula",
        "breastfeed", "breastfeeding", "bottle", "food", "menu",
        "nutrition", "allergic to",
    ],
    "Sleep & Naptime": [
        "nap", "sleep", "sleeping", "bedtime", "crib", "nap time",
        "naptime",
    ],
    "Safety & Security": [
        "safety", "secure", "security", "pickup", "pick-up", "drop off",
        "dropoff", "drop-off", "emergency", "cctv", "camera", "authorized",
        "authorised",
    ],
    "Schedule & Hours": [
        "hours", "schedule", "opening", "closing", "holiday", "closed",
        "open on", "time slot", "drop-in", "part time", "part-time",
        "full time", "full-time",
    ],
    "Activities & Curriculum": [
        "activity", "activities", "curriculum", "learning", "program",
        "programme", "class", "classes", "outing", "field trip", "play",
    ],
    "Staff & Facility": [
        "staff", "teacher", "caregiver", "ratio", "facility", "classroom",
        "clean", "cleanliness", "qualification", "certified", "license",
        "licence",
    ],
}

DEFAULT_THEME = "General"

# Matches common phone number formats, e.g. +1 555-123-4567, (555) 123-4567,
# 555.123.4567, 07123456789.
PHONE_RE = re.compile(
    r"(\+?\d{1,3}[\s.-]?)?(\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}"
)

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")

# A message line is treated as a "question" if it ends with '?' or opens
# with a common interrogative/request word.
QUESTION_STARTERS = (
    "who", "what", "when", "where", "why", "how", "is", "are", "can",
    "could", "do", "does", "did", "will", "would", "should", "may",
    "is there", "are there",
)
