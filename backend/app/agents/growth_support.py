import json
from typing import TypedDict
from pydantic import BaseModel, Field
from langgraph.graph import StateGraph, START, END
from app.agents.tools.registry import build_tools


class Strategy(BaseModel):
    summary: str = Field(max_length=1500)
    recommendations: list[str] = Field(min_length=1, max_length=3)
    email_draft: str = Field(max_length=480)


class Review(BaseModel):
    passed: bool
    issues: list[str] = Field(max_length=5)


class State(TypedDict, total=False):
    goal: str
    days: int
    evidence: dict
    strategy: dict
    review: dict
    attempts: int
