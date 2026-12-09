from app.services.grounded import guardrails, run, Strategy, Content, Review


def test_first_purchase_eligibility():
    sources = [{"text": "First-time customers receive 12% discount."}]

    errors = guardrails({"text": "12% discount", "citations": [1]}, sources, "email")

    assert "Include first-purchase eligibility" in errors


def test_guardrails():
    sources = [{"text": "First-time customers receive 12% discount."}]
    assert not guardrails(
        {"text": "12% discount on your first purchase", "citations": [1]}, sources, "email"
    )
    assert guardrails({"text": "20% discount", "citations": [1]}, sources, "email")
    assert guardrails({"text": "hypothetical offer", "citations": []}, sources, "email")
    assert guardrails({"text": "hello", "citations": [2]}, sources, "email")


class Fake:
    def with_structured_output(self, schema):
        class Bound:
            def invoke(self, messages):
                return {
                    Strategy: {
                        "segment": "No purchases",
                        "rationale": "test",
                        "recommendations": [],
                    },
                    Content: {"text": "Welcome", "citations": []},
                    Review: {"passed": True, "issues": []},
                }[schema]

        return Bound()


def test_workflow():
    out = run("Welcome buyers", "email", {}, [], {"No purchases": 1}, Fake())
    assert out["review"]["passed"] and out["llm_calls"] == 3
    out = run("Welcome buyers", "email", {}, [], {}, Fake())
    assert not out["review"]["passed"] and out["llm_calls"] == 6
