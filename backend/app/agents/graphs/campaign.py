from app.agents.campaign_support import StateGraph, State, START, END
from app.agents.nodes.campaign import build_nodes


def generate(goal, channel, audience, model):
    plan, target, write = build_nodes(model)

    graph = StateGraph(State)
    for name, node in [("plan", plan), ("target", target), ("write", write)]:
        graph.add_node(name, node)
    graph.add_edge(START, "plan")
    graph.add_edge("plan", "target")
    graph.add_edge("target", "write")
    graph.add_edge("write", END)
    result = graph.compile().invoke({"goal": goal, "channel": channel, "audience": audience})
    return result["plan"], result["drafts"]
