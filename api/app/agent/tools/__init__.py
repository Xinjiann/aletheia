"""Tool registry. Each tool exposes:
- name: function name the model calls
- spec: {name, description, parameters} — JSON Schema. The registry wraps this
  in the OpenAI/Moonshot {"type":"function","function":...} envelope.
- run(input, ctx) -> str: returns a string result for the LLM.

`ctx` is a ToolContext with query_id, db session, and an emit() callback for
side-effect events like finding_added.
"""

from dataclasses import dataclass
from typing import Any, Awaitable, Callable

from sqlalchemy.ext.asyncio import AsyncSession

from app.agent.events import Event
from app.agent.tools import (
    fetch_page,
    finish,
    gdelt_search,
    note_finding,
    reddit_search,
    web_search,
    wiki_multilang,
    x_search,
)


@dataclass
class ToolContext:
    query_id: str
    session: AsyncSession
    emit: Callable[[Event], Awaitable[None]]


@dataclass
class Tool:
    name: str
    spec: dict[str, Any]
    run: Callable[[dict[str, Any], ToolContext], Awaitable[str]]


TOOLS: list[Tool] = [
    Tool(web_search.NAME, web_search.SPEC, web_search.run),
    Tool(reddit_search.NAME, reddit_search.SPEC, reddit_search.run),
    Tool(gdelt_search.NAME, gdelt_search.SPEC, gdelt_search.run),
    Tool(x_search.NAME, x_search.SPEC, x_search.run),
    Tool(wiki_multilang.NAME, wiki_multilang.SPEC, wiki_multilang.run),
    Tool(fetch_page.NAME, fetch_page.SPEC, fetch_page.run),
    Tool(note_finding.NAME, note_finding.SPEC, note_finding.run),
    Tool(finish.NAME, finish.SPEC, finish.run),
]

BY_NAME: dict[str, Tool] = {t.name: t for t in TOOLS}
# OpenAI / Moonshot function-calling wire format.
SPECS: list[dict[str, Any]] = [{"type": "function", "function": t.spec} for t in TOOLS]
