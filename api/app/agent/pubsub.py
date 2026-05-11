"""In-memory pub/sub for streaming agent events to SSE subscribers.

MVP-scoped: single-process only. For multi-worker deployment, swap this for
Redis pub/sub or Postgres LISTEN/NOTIFY.
"""

import asyncio
from collections import defaultdict

from app.agent.events import Event

_channels: dict[str, list[asyncio.Queue[Event | None]]] = defaultdict(list)


def subscribe(query_id: str) -> asyncio.Queue[Event | None]:
    q: asyncio.Queue[Event | None] = asyncio.Queue()
    _channels[query_id].append(q)
    return q


def unsubscribe(query_id: str, q: asyncio.Queue[Event | None]) -> None:
    if q in _channels.get(query_id, []):
        _channels[query_id].remove(q)
    if not _channels.get(query_id):
        _channels.pop(query_id, None)


async def publish(query_id: str, event: Event) -> None:
    for q in list(_channels.get(query_id, [])):
        await q.put(event)


async def close(query_id: str) -> None:
    """Signal end-of-stream to all subscribers."""
    for q in list(_channels.get(query_id, [])):
        await q.put(None)
