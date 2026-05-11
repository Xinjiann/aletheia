"""General web search via Tavily. Falls back to stub data if no API key."""

from typing import TYPE_CHECKING, Any

import httpx

from app.config import get_settings

if TYPE_CHECKING:
    from app.agent.tools import ToolContext

NAME = "web_search"
SPEC: dict[str, Any] = {
    "name": NAME,
    "description": (
        "Search the open web for sources on a topic. Use for mainstream news, "
        "blogs, and general-purpose discovery. Prefer specific queries over broad ones. "
        "Returns titles, URLs, and short snippets."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "query": {"type": "string", "description": "Search query"},
            "language": {
                "type": "string",
                "description": "ISO language hint (e.g. 'en', 'zh', 'ru'). Optional.",
            },
            "max_results": {"type": "integer", "default": 8, "minimum": 1, "maximum": 15},
        },
        "required": ["query"],
    },
}


async def run(input: dict[str, Any], ctx: "ToolContext") -> str:
    settings = get_settings()
    query = input["query"]
    max_results = input.get("max_results", 8)

    if not settings.tavily_api_key:
        return _stub(query)

    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.post(
            "https://api.tavily.com/search",
            json={
                "api_key": settings.tavily_api_key,
                "query": query,
                "search_depth": "basic",
                "max_results": max_results,
            },
        )
        resp.raise_for_status()
        data = resp.json()

    lines = []
    for r in data.get("results", []):
        lines.append(f"- [{r.get('title', '')}]({r.get('url', '')})\n  {r.get('content', '')[:300]}")
    return "\n".join(lines) or "(no results)"


def _stub(query: str) -> str:
    return (
        f"[STUB web_search] No TAVILY_API_KEY set. Pretending to search for: {query!r}\n"
        "To enable real results, set TAVILY_API_KEY in api/.env."
    )
