"""Compare Wikipedia entries across languages. The same topic often has
substantively different coverage in different language editions.

TODO: implement via MediaWiki API:
GET https://{lang}.wikipedia.org/w/api.php?action=query&prop=extracts&titles=...
"""

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from app.agent.tools import ToolContext

NAME = "wiki_multilang"
SPEC: dict[str, Any] = {
    "name": NAME,
    "description": (
        "Fetch Wikipedia article summaries for a topic across multiple language editions. "
        "Useful for spotting framing differences (e.g. en vs zh vs ru articles on the same event)."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "topic": {"type": "string"},
            "languages": {
                "type": "array",
                "items": {"type": "string"},
                "default": ["en", "zh", "ru"],
            },
        },
        "required": ["topic"],
    },
}


async def run(input: dict[str, Any], ctx: "ToolContext") -> str:
    return f"[STUB wiki_multilang] topic={input['topic']!r}. Implement via MediaWiki API per language."
