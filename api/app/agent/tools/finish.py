"""Explicit completion signal. The agent must call this to stop the loop.

We require an explicit reason so we can validate coverage (e.g. at least N
languages, at least M findings) before accepting the finish.
"""

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from app.agent.tools import ToolContext

NAME = "finish"
SPEC: dict[str, Any] = {
    "name": NAME,
    "description": (
        "Call this only when you have gathered enough diverse evidence to represent the "
        "landscape of viewpoints. State briefly what you covered (which languages, source "
        "types, perspective categories). Do not call early — minimum 3 distinct languages "
        "and 5 findings unless the topic is genuinely narrow."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "reason": {
                "type": "string",
                "description": "Brief summary of coverage achieved.",
            },
        },
        "required": ["reason"],
    },
}


async def run(input: dict[str, Any], ctx: "ToolContext") -> str:
    # The loop watches for this tool name to break — return value is mostly for symmetry.
    return f"Finished: {input['reason']}"
