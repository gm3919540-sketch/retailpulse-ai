import pytest
from app.services.knowledge import extract


def test_text_chunks():
    chunks = extract("policy.txt", b"Returns accepted within 14 days.")
    assert chunks == [(1, "Returns accepted within 14 days.")]


def test_empty_and_unsupported():
    for name, raw in [("empty.txt", b""), ("bad.exe", b"abc")]:
        with pytest.raises(ValueError):
            extract(name, raw)


def test_mock_embedding(monkeypatch):
    from app.services import knowledge

    class Fake:
        def embed_query(self, text):
            return [0.1] * 768

    monkeypatch.setattr(knowledge, "encoder", lambda: Fake())
    knowledge.query_embedding.cache_clear()
    try:
        assert len(knowledge.query_embedding("test")) == 768
        with pytest.raises(ValueError):
            knowledge.validate_vector([0.1] * 384)
    finally:
        knowledge.query_embedding.cache_clear()
