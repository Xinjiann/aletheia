"""Phase 1: open-ended agent loop (Moonshot/Kimi via OpenAI-compatible API).

The agent has free reign to pick tools and search strategy. The only constraints:
- Hard cap on iterations
- Must call `finish()` to declare completion
- All structured evidence must go through `note_finding`

Loop terminates when:
- `finish()` is called (success)
- No tool_calls in response (treat as implicit finish; warn)
- Iteration cap hit (forced stop, mark as truncated)
"""

import asyncio
import json
import logging
from typing import Any
from uuid import UUID

from openai import AsyncOpenAI
from sqlalchemy.ext.asyncio import AsyncSession

from app.agent import pubsub, synthesis
from app.agent.events import Event, make
from app.agent.tools import BY_NAME, SPECS, ToolContext
from app.config import get_settings
from app.db.models import Event as EventRow
from app.db.models import Query
from app.db.session import SessionLocal

log = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are Aletheia, an agent that surfaces the full landscape of perspectives on a topic.

Your job is not to answer the user's question — it is to map how this topic is discussed across
languages, regions, and ideological angles, then let Phase 2 synthesis cluster the evidence into
viewpoints. The user will read raw perspectives, not your conclusions.

Working principles:
1. **Diversify aggressively.** A single-language, single-region search is a failure. Always pursue
   at least 3 languages relevant to the topic. For geopolitical topics, the local language of every
   involved party is mandatory.
2. **Source types matter.** Mix mainstream news (gdelt_search, web_search), grassroots opinion
   (reddit_search, x_search), and reference (wiki_multilang). One-source coverage is shallow.
3. **Record every meaningful viewpoint via `note_finding`.** Quote the source directly in its
   original language; translate only if non-English. Stance labels should be short, neutral noun
   phrases — describe the position, do not evaluate it.
4. **Quality over quantity.** Skip noisy/low-engagement social posts. Prefer high-signal sources.
5. **Stop when you have coverage, not when you have an answer.** Call `finish` with a one-line
   summary of what you covered.

Begin by planning briefly which tools you'll call and in which languages, then execute. Use
parallel tool calls when independent.
"""


async def run_agent(query_id: str, question: str) -> None:
    """Drive the agent loop end-to-end. Publishes events; updates DB."""
    settings = get_settings()
    client = AsyncOpenAI(api_key=settings.moonshot_api_key, base_url=settings.moonshot_base_url)
    seq = 0

    async def emit(event: Event) -> None:
        nonlocal seq
        async with SessionLocal() as s:
            s.add(EventRow(query_id=UUID(query_id), seq=seq, type=event["type"], payload=event["payload"]))
            await s.commit()
        seq += 1
        await pubsub.publish(query_id, event)

    async with SessionLocal() as session:
        await _mark_query(session, query_id, "running")

        messages: list[dict[str, Any]] = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": question},
        ]
        finished = False

        try:
            for iteration in range(settings.agent_max_iterations):
                await emit(make("iteration_start", number=iteration + 1))

                response = await client.chat.completions.create(
                    model=settings.agent_model,
                    messages=messages,  # type: ignore[arg-type]
                    tools=SPECS,  # type: ignore[arg-type]
                    max_tokens=4096,
                )
                msg = response.choices[0].message

                if msg.content:
                    await emit(make("model_text", text=msg.content))

                # Append the assistant turn (preserve tool_calls for the model's memory).
                assistant_msg: dict[str, Any] = {"role": "assistant", "content": msg.content or ""}
                if msg.tool_calls:
                    assistant_msg["tool_calls"] = [
                        {
                            "id": tc.id,
                            "type": "function",
                            "function": {"name": tc.function.name, "arguments": tc.function.arguments},
                        }
                        for tc in msg.tool_calls
                    ]
                messages.append(assistant_msg)

                tool_calls = msg.tool_calls or []
                if not tool_calls:
                    log.warning("agent stopped without finish() — query=%s", query_id)
                    break

                tool_results = await _run_tools(tool_calls, session, query_id, emit)
                messages.extend(tool_results)

                if any(tc.function.name == "finish" for tc in tool_calls):
                    finished = True
                    break
            else:
                await emit(make("model_text", text="(Iteration cap reached — stopping.)"))

            await emit(make("phase_change", phase="synthesis"))
            await synthesis.run(query_id, emit)

            await _mark_query(session, query_id, "done")
            await emit(make("done", finished=finished))
        except Exception as e:  # noqa: BLE001
            log.exception("agent loop crashed")
            await emit(make("error", message=str(e)))
            await _mark_query(session, query_id, "error")
        finally:
            await pubsub.close(query_id)


async def _run_tools(
    tool_calls: list[Any],
    session: AsyncSession,
    query_id: str,
    emit: Any,
) -> list[dict[str, Any]]:
    """Execute tool calls (parallel where safe) and return tool-role message dicts."""
    ctx = ToolContext(query_id=query_id, session=session, emit=emit)

    async def execute_one(tc: Any) -> dict[str, Any]:
        name = tc.function.name
        try:
            input = json.loads(tc.function.arguments or "{}")
        except json.JSONDecodeError:
            input = {}
        await emit(make("tool_call", id=tc.id, name=name, input=input))

        tool = BY_NAME.get(name)
        if not tool:
            result = f"[error] unknown tool {name}"
        else:
            try:
                result = await tool.run(input, ctx)
            except Exception as e:  # noqa: BLE001
                log.exception("tool %s failed", name)
                result = f"[error] {e}"
        await emit(make("tool_result", id=tc.id, name=name, summary=_summarize(result)))
        return {"role": "tool", "tool_call_id": tc.id, "content": result}

    # note_finding/finish share the session — serialize them. Read-only tools run in parallel.
    serial = [tc for tc in tool_calls if tc.function.name in {"note_finding", "finish"}]
    parallel = [tc for tc in tool_calls if tc.function.name not in {"note_finding", "finish"}]

    results: list[dict[str, Any]] = []
    if parallel:
        results.extend(await asyncio.gather(*[execute_one(tc) for tc in parallel]))
    for tc in serial:
        results.append(await execute_one(tc))

    # Restore original order — OpenAI requires tool messages immediately follow the assistant
    # message in the same order as the tool_calls list.
    by_id = {r["tool_call_id"]: r for r in results}
    return [by_id[tc.id] for tc in tool_calls]


def _summarize(result: str, limit: int = 200) -> str:
    return result if len(result) <= limit else result[:limit] + "…"


async def _mark_query(session: AsyncSession, query_id: str, status: str) -> None:
    q = await session.get(Query, UUID(query_id))
    if q:
        q.status = status
        await session.commit()
