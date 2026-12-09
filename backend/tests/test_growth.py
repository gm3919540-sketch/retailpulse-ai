from app.services.growth import analyze, Strategy, Review


class Tool:
    def __init__(self, name):
        self.name = name

    def invoke(self, args):
        return {"args": args}


def tools(db, user):
    return [
        Tool(n)
        for n in [
            "get_sales_report",
            "get_top_products",
            "get_top_customers",
            "get_inactive_customers",
            "get_low_stock_products",
            "get_customer_segments",
        ]
    ]


class Fake:
    def __init__(self, reviews):
        self.reviews = iter(reviews)
        self.calls = 0

    def with_structured_output(self, schema):
        parent = self

        class Bound:
            def invoke(self, messages):
                parent.calls += 1
                if schema is Strategy:
                    return Strategy(
                        summary="Test", recommendations=["Review stock"], email_draft="Welcome"
                    )
                return next(parent.reviews)

        return Bound()


def test_growth_pass():
    m = Fake([Review(passed=True, issues=[])])
    r = analyze("Improve sales", 30, None, None, m, tools)
    assert r["status"] == "NEEDS_HUMAN_REVIEW" and m.calls == r["llm_calls"] == 2
    assert len(r["evidence"]) == 6


def test_growth_bounded_revision():
    m = Fake([Review(passed=False, issues=["Unsupported claim"])] * 2)
    r = analyze("Improve sales", 30, None, None, m, tools)
    assert r["status"] == "NEEDS_REVISION" and m.calls == r["llm_calls"] == 4


def test_growth_revision_passes():
    m = Fake([Review(passed=False, issues=["Unsupported claim"]), Review(passed=True, issues=[])])
    r = analyze("Improve sales", 30, None, None, m, tools)
    assert r["status"] == "NEEDS_HUMAN_REVIEW" and m.calls == 4
