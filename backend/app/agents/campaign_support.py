from typing import Literal, TypedDict
from pydantic import BaseModel, Field
from langgraph.graph import StateGraph, START, END
from app.integrations.gemini import AISettings, get_model

Segment = Literal["All", "No purchases", "Lost", "At Risk", "Champion", "Loyal", "New", "Regular"]


class Plan(BaseModel):
    segment: Segment = "All"
    min_recency_days: int | None = Field(default=None, ge=0)
    rationale: str = Field(max_length=500)


class Message(BaseModel):
    text: str = Field(min_length=1, max_length=480)


class State(TypedDict, total=False):
    goal: str
    channel: str
    audience: list[dict]
    plan: dict
    selected: list[dict]
    drafts: list[dict]
