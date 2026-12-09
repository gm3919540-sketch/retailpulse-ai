from app.agents.conversations_support import StateGraph, State, START, END
from app.agents.nodes.conversations import build_nodes


def graph(db, user, model, cp):
    collect, answer, review, finish = build_nodes(db, user, model)

    g = StateGraph(State)
    for name, node in [
        ("collect", collect),
        ("answer", answer),
        ("review", review),
        ("finish", finish),
    ]:
        g.add_node(name, node)
    g.add_edge(START, "collect")
    g.add_edge("collect", "answer")
    g.add_edge("answer", "review")
    g.add_edge("review", "finish")
    g.add_edge("finish", END)
    return g.compile(checkpointer=cp)
