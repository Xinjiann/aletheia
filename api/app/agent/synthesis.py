"""Phase 2: deterministic synthesis pipeline (LangGraph).

Takes the findings the agent recorded and produces clustered Perspective rows.
For MVP this is a 3-node graph:

   load_findings  →  cluster_stances  →  write_perspectives

Each node is a pure async function. Phase 2 is intentionally *not* an agent —
we force structure to keep output reliable.

TODO:
- cluster_stances currently does naive LLM-based grouping. Upgrade to:
  1. embedding-based pre-clustering to reduce LLM context
  2. ask LLM to label clusters
  3. validate every label has >= N supporting findings
"""

import json
import logging
from typing import Any, Awaitable, Callable, TypedDict
from uuid import UUID

from langgraph.graph import END, START, StateGraph
from openai import AsyncOpenAI
from sqlalchemy import select

from app.agent.events import Event, make
from app.config import get_settings
from app.db.models import Finding, Perspective
from app.db.session import SessionLocal

log = logging.getLogger(__name__)

Emit = Callable[[Event], Awaitable[None]]


class SynthState(TypedDict):
    query_id: str
    emit: Emit
    findings: list[dict[str, Any]]
    perspectives: list[dict[str, Any]]


async def _load_findings(state: SynthState) -> SynthState:
    async with SessionLocal() as s:
        rows = (
            await s.execute(
                select(Finding).where(Finding.query_id == UUID(state["query_id"]))
            )
        ).scalars().all()
    state["findings"] = [
        {
            "id": str(f.id),
            "stance": f.stance,
            "quote": f.quote,
            "source_url": f.source_url,
            "language": f.language,
            "region": f.region,
        }
        for f in rows
    ]
    return state


async def _cluster_stances(state: SynthState) -> SynthState:
    if not state["findings"]:
        state["perspectives"] = []
        return state

    settings = get_settings()
    client = AsyncOpenAI(api_key=settings.moonshot_api_key, base_url=settings.moonshot_base_url)

    findings_payload = json.dumps(state["findings"], ensure_ascii=False, indent=2)
    prompt = f"""You are clustering findings into distinct viewpoints (perspectives).

Each finding has a stance label, a quote, a source, and a language/region.

Group findings that express substantively the same viewpoint into one perspective,
even if the stance labels differ slightly. Two findings belong to the same perspective
ONLY if a thoughtful reader would say "these are saying the same thing".

For each perspective produce:
- label: short neutral noun phrase (max 8 words)
- summary: 1-2 sentences describing the viewpoint, attributing nothing
- finding_ids: list of finding ids supporting it

Output ONLY a JSON array of perspectives, no prose. Example:
[{{"label":"...","summary":"...","finding_ids":["id1","id2"]}}]

Findings:
{findings_payload}
"""

    response = await client.chat.completions.create(
        model=settings.agent_model,
        max_tokens=4096,
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"},
    )
    text = (response.choices[0].message.content or "").strip()

    try:
        parsed = json.loads(text)
        # json_object mode forces an object; the agent may wrap the array under any key.
        if isinstance(parsed, dict):
            for v in parsed.values():
                if isinstance(v, list):
                    clusters = v
                    break
            else:
                clusters = []
        elif isinstance(parsed, list):
            clusters = parsed
        else:
            clusters = []
    except json.JSONDecodeError:
        log.warning("synthesis: clustering output not valid JSON, falling back to one-finding-per-perspective")
        clusters = [
            {"label": f["stance"], "summary": f["quote"][:200], "finding_ids": [f["id"]]}
            for f in state["findings"]
        ]

    # Enrich with language/region aggregations
    by_id = {f["id"]: f for f in state["findings"]}
    for c in clusters:
        ids = c.get("finding_ids", [])
        langs, regions = set(), set()
        for fid in ids:
            f = by_id.get(fid)
            if not f:
                continue
            langs.add(f.get("language") or "")
            if f.get("region"):
                regions.add(f["region"])
        c["languages"] = sorted(x for x in langs if x)
        c["regions"] = sorted(regions)

    state["perspectives"] = clusters
    return state


async def _write_perspectives(state: SynthState) -> SynthState:
    async with SessionLocal() as s:
        for p in state["perspectives"]:
            row = Perspective(
                query_id=UUID(state["query_id"]),
                label=p["label"],
                summary=p["summary"],
                finding_ids=p.get("finding_ids", []),
                languages=p.get("languages", []),
                regions=p.get("regions", []),
            )
            s.add(row)
        await s.commit()

    for p in state["perspectives"]:
        await state["emit"](make("perspective", **p))
    return state


def _build_graph():
    graph = StateGraph(SynthState)
    graph.add_node("load_findings", _load_findings)
    graph.add_node("cluster_stances", _cluster_stances)
    graph.add_node("write_perspectives", _write_perspectives)
    graph.add_edge(START, "load_findings")
    graph.add_edge("load_findings", "cluster_stances")
    graph.add_edge("cluster_stances", "write_perspectives")
    graph.add_edge("write_perspectives", END)
    return graph.compile()


_compiled = _build_graph()


async def run(query_id: str, emit: Emit) -> None:
    await _compiled.ainvoke({"query_id": query_id, "emit": emit, "findings": [], "perspectives": []})
