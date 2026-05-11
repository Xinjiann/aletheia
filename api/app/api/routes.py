"""HTTP routes.

POST /query              create a query, start the agent loop in background
GET  /query/{id}         current query state + findings + perspectives
GET  /query/{id}/stream  SSE event stream (live + replay of buffered events)
"""

import asyncio
import json
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from app.agent import loop, pubsub
from app.db.models import Event, Finding, Perspective, Query
from app.db.session import get_session

router = APIRouter()


class QueryCreate(BaseModel):
    question: str


class QueryOut(BaseModel):
    id: str
    question: str
    status: str


@router.post("/query", response_model=QueryOut)
async def create_query(
    body: QueryCreate, session: AsyncSession = Depends(get_session)
) -> QueryOut:
    q = Query(question=body.question.strip())
    if not q.question:
        raise HTTPException(400, "question is required")
    session.add(q)
    await session.commit()
    await session.refresh(q)
    # Fire-and-forget the agent loop. Errors are captured inside run_agent.
    asyncio.create_task(loop.run_agent(str(q.id), q.question))
    return QueryOut(id=str(q.id), question=q.question, status=q.status)


@router.get("/query/{query_id}")
async def get_query(query_id: UUID, session: AsyncSession = Depends(get_session)) -> dict:
    q = await session.get(Query, query_id)
    if not q:
        raise HTTPException(404, "not found")
    findings = (
        await session.execute(select(Finding).where(Finding.query_id == query_id))
    ).scalars().all()
    perspectives = (
        await session.execute(select(Perspective).where(Perspective.query_id == query_id))
    ).scalars().all()
    return {
        "id": str(q.id),
        "question": q.question,
        "status": q.status,
        "findings": [
            {
                "id": str(f.id),
                "stance": f.stance,
                "quote": f.quote,
                "quote_translated": f.quote_translated,
                "source_url": f.source_url,
                "source_name": f.source_name,
                "language": f.language,
                "region": f.region,
            }
            for f in findings
        ],
        "perspectives": [
            {
                "id": str(p.id),
                "label": p.label,
                "summary": p.summary,
                "finding_ids": p.finding_ids,
                "languages": p.languages,
                "regions": p.regions,
            }
            for p in perspectives
        ],
    }


@router.get("/query/{query_id}/stream")
async def stream_query(query_id: UUID, session: AsyncSession = Depends(get_session)):
    q = await session.get(Query, query_id)
    if not q:
        raise HTTPException(404, "not found")

    # Replay buffered events first (so reconnecting clients catch up), then live tail.
    past = (
        await session.execute(
            select(Event).where(Event.query_id == query_id).order_by(Event.seq)
        )
    ).scalars().all()
    is_terminal = q.status in {"done", "error"}

    subscription = None if is_terminal else pubsub.subscribe(str(query_id))

    async def gen():
        try:
            for e in past:
                yield {"event": e.type, "data": json.dumps(e.payload, ensure_ascii=False)}
            if subscription is None:
                return
            while True:
                evt = await subscription.get()
                if evt is None:
                    return
                yield {"event": evt["type"], "data": json.dumps(evt["payload"], ensure_ascii=False)}
        finally:
            if subscription is not None:
                pubsub.unsubscribe(str(query_id), subscription)

    return EventSourceResponse(gen())
