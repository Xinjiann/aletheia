"""X (Twitter) search via Apify or RapidAPI scraper.

TODO: integrate Apify Tweet Scraper actor. Filter min engagement to suppress noise.
"""

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from app.agent.tools import ToolContext

NAME = "x_search"
SPEC: dict[str, Any] = {
    "name": NAME,
    "description": (
        "Search X (Twitter) for public posts. Use to surface real-time opinion. "
        "Always set min_engagement to filter out low-signal posts."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "query": {"type": "string"},
            "language": {"type": "string"},
            "min_engagement": {"type": "integer", "default": 50},
            "max_results": {"type": "integer", "default": 15},
        },
        "required": ["query"],
    },
}


async def run(input: dict[str, Any], ctx: "ToolContext") -> str:
    return f"[STUB x_search] query={input['query']!r}. Implement via Apify Tweet Scraper actor."
