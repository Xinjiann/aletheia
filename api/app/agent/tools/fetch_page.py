"""Fetch a URL and return cleaned content.

TODO: integrate Firecrawl or Jina Reader. Both convert arbitrary pages to clean
markdown, which is what we want to feed the LLM.
"""

from typing import TYPE_CHECKING, Any

import httpx

if TYPE_CHECKING:
    from app.agent.tools import ToolContext

NAME = "fetch_page"
SPEC: dict[str, Any] = {
    "name": NAME,
    "description": (
        "Fetch a specific URL and return its main content as markdown. "
        "Use after a search tool surfaces a high-value link you want to read in full."
    ),
    "parameters": {
        "type": "object",
        "properties": {"url": {"type": "string"}},
        "required": ["url"],
    },
}


async def run(input: dict[str, Any], ctx: "ToolContext") -> str:
    url = input["url"]
    # MVP: use Jina Reader free tier as a placeholder — prepend r.jina.ai/.
    # Replace with Firecrawl for production quality.
    reader_url = f"https://r.jina.ai/{url}"
    try:
        async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
            resp = await client.get(reader_url)
            resp.raise_for_status()
            text = resp.text
        return text[:8000]
    except Exception as e:
        return f"[fetch_page error] {e}"
