"""Reddit search. TODO: implement via official Reddit API (PRAW or direct OAuth)."""

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from app.agent.tools import ToolContext

NAME = "reddit_search"
SPEC: dict[str, Any] = {
    "name": NAME,
    "description": (
        "Search Reddit posts and top comments. Use when you want grassroots opinion "
        "from English-speaking forum users. Filters by subreddit if provided."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "query": {"type": "string"},
            "subreddit": {"type": "string", "description": "Optional subreddit to scope to."},
            "min_score": {"type": "integer", "default": 50},
        },
        "required": ["query"],
    },
}


async def run(input: dict[str, Any], ctx: "ToolContext") -> str:
    # TODO: implement. For MVP, returns stub.
    return f"[STUB reddit_search] query={input['query']!r}. Implement via Reddit OAuth API."
