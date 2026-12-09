from app.services.campaign import generate, Plan, Message


class FakeModel:
    def with_structured_output(self, schema):
        class Runner:
            def invoke(self, messages):
                assert "private@example.com" not in str(messages)
                return (
                    Plan(segment="New", rationale="test")
                    if schema is Plan
                    else Message(text="Thanks for shopping with us!")
                )

        return Runner()


def test_campaign_graph():
    audience = [
        dict(customer_id="one", segment="New", recency_days=0, frequency=1, monetary_minor=100),
        dict(customer_id="two", segment="Lost", recency_days=200, frequency=1, monetary_minor=100),
    ]
    plan, drafts = generate("Thank new customers", "email", audience, FakeModel())
    assert plan["segment"] == "New"
    assert [x["customer_id"] for x in drafts] == ["one"]
