from app.agents.copilot_support import build_tools, ToolMessage, END


def build_nodes(db, user, model):
    import json

    tools = build_tools(db, user)
    registry = {t.name: t for t in tools}
    bound = model.bind_tools(tools)
    trace = []
    rounds = 0

    def reason(state):
        nonlocal rounds
        rounds += 1
        return {"messages": [bound.invoke(state["messages"])]}

    def execute(state):
        messages = []
        for call in state["messages"][-1].tool_calls:
            name = call["name"]
            if len(trace) >= 8 or name not in registry:
                result = {"error": "Tool unavailable or budget exhausted"}
            else:
                try:
                    result = registry[name].invoke(call["args"])
                except ValueError:
                    result = {"error": "Invalid tool arguments"}
                trace.append({"tool": name, "result": result})
            messages.append(
                ToolMessage(content=json.dumps(result, default=str), tool_call_id=call["id"])
            )
        return {"messages": messages}

    def route(state):
        return (
            "tools" if state["messages"][-1].tool_calls and rounds < 5 and len(trace) < 8 else END
        )

    return reason, execute, route, trace
