from app.services.conversations import safe_answer


def test_review_pass():
    assert safe_answer("Revenue is 100", {"passed": True, "issues": []}) == "Revenue is 100"


def test_review_failure():
    assert "could not verify" in safe_answer("Invented", {"passed": False, "issues": []})


def test_review_inconsistent():
    assert "could not verify" in safe_answer(
        "Invented", {"passed": True, "issues": ["unsupported"]}
    )
