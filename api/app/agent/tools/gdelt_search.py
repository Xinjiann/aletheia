"""GDELT cross-language news search.

TODO: implement via GDELT 2.0 DOC API:
https://api.gdeltproject.org/api/v2/doc/doc?query=...&format=json
This is the highest-leverage tool for multi-language news coverage.
"""

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from app.agent.tools import ToolContext

NAME = "gdelt_search"
SPEC: dict[str, Any] = {
    "name": NAME,
    "description": (
        "Search GDELT for global news coverage across 100+ languages. "
        "Best for comparing how the same event is reported in different countries/languages. "
        "Returns articles with source country, language, and tone score."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "query": {"type": "string"},
            "timespan": {
                "type": "string",
                "description": "e.g. '7d', '24h', '1m'. Defaults to 7d.",
                "default": "7d",
            },
            "languages": {
                "type": "array",
                "items": {"type": "string"},
                "description": "ISO language filters, e.g. ['eng','zho','rus'].",
            },
        },
        "required": ["query"],
    },
}


async def run(input: dict[str, Any], ctx: "ToolContext") -> str:
    return f"[STUB gdelt_search] query={input['query']!r}. Implement via GDELT 2.0 DOC API."
