"""Theme classification for collated questions."""

from qa_automation.config import DEFAULT_THEME, THEME_KEYWORDS


def classify(question: str) -> str:
    """Return the theme with the most keyword hits in `question`.

    Ties go to whichever theme is listed first in THEME_KEYWORDS.
    Falls back to DEFAULT_THEME when nothing matches.
    """
    lowered = question.lower()
    best_theme = DEFAULT_THEME
    best_score = 0
    for theme, keywords in THEME_KEYWORDS.items():
        score = sum(1 for kw in keywords if kw in lowered)
        if score > best_score:
            best_score = score
            best_theme = theme
    return best_theme
