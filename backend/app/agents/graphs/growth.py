from app.agents.growth_support import StateGraph, State, START, END, build_tools
from app.agents.nodes.growth import build_nodes


def analyze(goal, days, db, user, model, tool_factory=build_tools):
    intelligence, strategy, review = build_nodes(db, user, model, tool_factory)

    graph = StateGraph(State)
    graph.add_node("intelligence", intelligence)
    graph.add_node("strategy_content", strategy)
    graph.add_node("critic", review)
    graph.add_edge(START, "intelligence")
    graph.add_edge("intelligence", "strategy_content")
    graph.add_edge("strategy_content", "critic")
    graph.add_conditional_edges(
        "critic",
        lambda s: "strategy_content" if not s["review"]["passed"] and s["attempts"] < 2 else END,
    )
    out = graph.compile().invoke({"goal": goal, "days": days}, config={"recursion_limit": 12})
    return {
        "status": "NEEDS_HUMAN_REVIEW" if out["review"]["passed"] else "NEEDS_REVISION",
        "evidence": out["evidence"],
        "strategy": out["strategy"],
        "review": out["review"],
        "llm_calls": out["attempts"] * 2,
    }
