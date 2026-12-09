import json
import re
from typing import Literal, TypedDict
from pydantic import BaseModel, Field
from langgraph.graph import StateGraph, START, END

Segment = Literal["All", "No purchases", "Lost", "At Risk", "Champion", "Loyal", "New", "Regular"]


class Strategy(BaseModel):
    segment: Segment
    rationale: str = Field(max_length=1000)
    recommendations: list[str] = Field(max_length=3)


class Content(BaseModel):
    text: str = Field(min_length=1, max_length=480)
    citations: list[int] = Field(default_factory=list)


class Review(BaseModel):
    passed: bool
    issues: list[str] = Field(default_factory=list)


class State(TypedDict, total=False):
    strategy: dict
    content: dict
    review: dict
    attempts: int


# Conservative lexical checks supplement, not replace, semantic review.
def guardrails(content, sources, channel):
    text = content["text"]
    ids = content["citations"]
    issues = []
    if any(i < 1 or i > len(sources) for i in ids):
        return ["Invalid source citation"]
    evidence = " ".join(sources[i - 1]["text"] for i in ids).lower()
    if channel == "sms" and len(text) > 160:
        issues.append("SMS exceeds 160 characters")
    if re.search(r"https?://|www\.", text, re.I):
        issues.append("Links not permitted")
    if re.search(r"\b(hypothetical|placeholder|tbd)\b", text, re.I):
        issues.append("Placeholder language")
    for value in re.findall(r"\d+(?:\.\d+)?\s*%|(?:₹|rs\.?\s*)\d+(?:\.\d+)?", text, re.I):
        normalize = lambda x: re.sub(r"\s+|rs\.?|₹", "", x.lower())
        if normalize(value) not in [
            normalize(v)
            for v in re.findall(r"\d+(?:\.\d+)?\s*%|(?:₹|rs\.?\s*)\d+(?:\.\d+)?", evidence, re.I)
        ]:
            issues.append("Unsupported numeric offer: " + value)
    if (
        re.search(
            r"\b(discount|coupon|offer|free|reward|return|replacement|shipping)\b", text, re.I
        )
        and not ids
    ):
        issues.append("Policy or offer claim needs citations")
    # Conservative checks for explicit percentage offers with caps and codes.
    if re.search(r"\d+(?:\.\d+)?\s*%", text):
        caps = re.findall(
            r"maximum discount\s*:\s*(?:rs\.?\s*|₹)([\d,]+(?:\.\d+)?)", evidence, re.I
        )
        for cap in caps:
            if not re.search(
                r"(?:up to|maximum(?: discount)?|capped at|save up to)\s*(?:rs\.?\s*|₹)"
                + re.escape(cap)
                + r"\b",
                text,
                re.I,
            ):
                issues.append("Include the documented maximum discount")
        codes = re.findall(r"discount code\s*:\s*([a-z0-9_-]+)", evidence, re.I)
        if codes and not any(
            re.search(r"\b" + re.escape(code) + r"\b", text, re.I) for code in codes
        ):
            issues.append("Include the documented coupon code")
        if "first-time" in evidence and not re.search(
            r"first[- ](?:time|purchase|order)", text, re.I
        ):
            issues.append("Include first-purchase eligibility")
    return issues
