from collections import Counter
from app.repositories.segments import calculate_segments as segments
from app.agents.tools.validation import bounded
from langchain_core.tools import tool


def build_customers_tools(db, user):

    @tool
    def get_top_customers(limit: int = 5) -> list:
        """Rank customers by lifetime recorded purchase value, using anonymous references."""
        rows = sorted(segments(user, db), key=lambda x: (-x["monetary_minor"], x["customer_id"]))
        return [
            {
                "rank": i + 1,
                "segment": r["segment"],
                "orders": r["frequency"],
                "monetary_minor": r["monetary_minor"],
            }
            for i, r in enumerate(rows[: bounded(limit, 20)])
            if r["frequency"]
        ]

    @tool
    def get_inactive_customers(days: int = 90) -> dict:
        """Count previous purchasers whose last purchase was at least the specified days ago."""
        bounded(days, 3650)
        rows = [
            r
            for r in segments(user, db)
            if r["recency_days"] is not None and r["recency_days"] >= days
        ]
        return {
            "days": days,
            "count": len(rows),
            "historical_revenue_minor": sum(r["monetary_minor"] for r in rows),
        }

    @tool
    def get_customer_segments() -> dict:
        """Count customers in each existing rule-based RFM segment."""
        return dict(Counter(r["segment"] for r in segments(user, db)))

    return get_top_customers, get_inactive_customers, get_customer_segments
