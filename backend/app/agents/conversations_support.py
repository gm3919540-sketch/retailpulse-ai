import json
import time
from contextlib import contextmanager
from typing import TypedDict
from pydantic import BaseModel, Field
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.postgres import PostgresSaver
from app.core.config import settings
from app.agents.tools.registry import build_tools


class Review(BaseModel):
    passed: bool
    issues: list[str] = Field(default_factory=list)


class State(TypedDict, total=False):
    history: list[dict]
    question: str
    evidence: dict
    answer: str
    review: dict
    metrics: dict


@contextmanager
def saver():
    uri = settings.DATABASE_URL.replace("postgresql+psycopg://", "postgresql://", 1)
    with PostgresSaver.from_conn_string(uri) as cp:
        yield cp


def safe_answer(answer, review):
    if not review["passed"] or review["issues"] or not answer.strip():
        return "I could not verify this answer against the available business evidence. Please narrow your question."
    return answer
