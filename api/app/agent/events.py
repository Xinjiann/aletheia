"""Event types streamed from the agent loop to the client (and persisted)."""

from typing import Any, Literal, TypedDict


class Event(TypedDict):
    type: str
    payload: dict[str, Any]


EventType = Literal[
    "iteration_start",
    "model_text",
    "tool_call",
    "tool_result",
    "finding_added",
    "phase_change",
    "perspective",
    "done",
    "error",
]


def make(type_: EventType, **payload: Any) -> Event:
    return {"type": type_, "payload": payload}
