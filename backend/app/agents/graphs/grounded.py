from app.agents.grounded_support import StateGraph, State, START, END
from app.agents.nodes.grounded import build_nodes


def run(goal, channel, evidence, sources, counts, model):
    strategy, content, critic = build_nodes(goal, channel, evidence, sources, counts, model)

    g = StateGraph(State)
    for name, node in [("strategy", strategy), ("content", content), ("critic", critic)]:
        g.add_node(name, node)
    g.add_edge(START, "strategy")
    g.add_edge("strategy", "content")
    g.add_edge("content", "critic")
    g.add_conditional_edges(
        "critic", lambda s: "strategy" if not s["review"]["passed"] and s["attempts"] < 2 else END
    )
    out = g.compile().invoke({"attempts": 0}, config={"recursion_limit": 12})
    return {**out, "llm_calls": out["attempts"] * 3}
