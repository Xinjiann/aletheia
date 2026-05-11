"""Record a structured finding (stance + quote + source) to the DB.

The agent MUST use this for every meaningful piece of evidence it surfaces, so
that Phase 2 synthesis has structured input rather than a chat transcript.
"""

from typing import TYPE_CHECKING, Any
from uuid import UUID

from app.agent.events import make
from app.db.models import Finding

if TYPE_CHECKING:
    from app.agent.tools import ToolContext

NAME = "note_finding"
SPEC: dict[str, Any] = {
    "name": NAME,
    "description": (
        "Record one piece of evidence you found. Call this whenever a source expresses a "
        "stance worth surfacing to the user. Be precise — extract the actual quote, do not "
        "paraphrase. The stance label should be a short noun phrase (e.g. 'supports sanctions', "
        "'frames as defensive action', 'official government line')."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "stance": {"type": "string", "description": "Short noun phrase describing the viewpoint."},
            "quote": {"type": "string", "description": "Direct quote from the source, in its original language."},
            "quote_translated": {
                "type": "string",
                "description": "English translation if the original is non-English. Optional.",
            },
            "source_url": {"type": "string"},
            "source_name": {"type": "string", "description": "Publication or author name."},
            "language": {"type": "string", "description": "ISO code, e.g. 'en', 'zh', 'ru'."},
            "region": {"type": "string", "description": "Country or region the source is from."},
        },
        "required": ["stance", "quote", "source_url", "language"],
    },
}


async def run(input: dict[str, Any], ctx: "ToolContext") -> str:
    finding = Finding(
        query_id=UUID(ctx.query_id),
        stance=input["stance"],
        quote=input["quote"],
        quote_translated=input.get("quote_translated"),
        source_url=input["source_url"],
        source_name=input.get("source_name"),
        language=input["language"],
        region=input.get("region"),
    )
    ctx.session.add(finding)
    await ctx.session.flush()
    await ctx.session.commit()

    await ctx.emit(
        make(
            "finding_added",
            id=str(finding.id),
            stance=finding.stance,
            quote=finding.quote,
            source_url=finding.source_url,
            source_name=finding.source_name,
            language=finding.language,
            region=finding.region,
        )
    )
    return f"Recorded finding {finding.id} ({finding.stance})."
