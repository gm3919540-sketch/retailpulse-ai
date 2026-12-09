from functools import lru_cache
from io import BytesIO
from uuid import uuid4
from sqlalchemy import select
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.models.knowledge import KnowledgeChunk


@lru_cache(maxsize=1)
def encoder():
    from langchain_google_genai import GoogleGenerativeAIEmbeddings
    from app.services.campaign import AISettings
    import os

    cfg = AISettings()
    if not cfg.GOOGLE_API_KEY:
        raise ValueError("GOOGLE_API_KEY missing")
    return GoogleGenerativeAIEmbeddings(
        model=os.getenv("GEMINI_EMBEDDING_MODEL", "models/gemini-embedding-001"),
        google_api_key=cfg.GOOGLE_API_KEY,
        output_dimensionality=768,
    )


def validate_vector(vector):
    if len(vector) != 768:
        raise ValueError("Unexpected embedding dimensions")
    return vector


@lru_cache(maxsize=128)
def query_embedding(text):
    return tuple(validate_vector(encoder().embed_query(text)))


def extract(name, raw):
    if name.lower().endswith(".txt"):
        pages = [(1, raw.decode("utf-8-sig"))]
    elif name.lower().endswith(".pdf"):
        from pypdf import PdfReader

        reader = PdfReader(BytesIO(raw))
        if reader.is_encrypted or len(reader.pages) > 50:
            raise ValueError("Encrypted or over 50 pages")
        pages = [(i, p.extract_text() or "") for i, p in enumerate(reader.pages, 1)]
    else:
        raise ValueError("Only PDF and TXT supported")
    if sum(len(t) for _, t in pages) > 200000:
        raise ValueError("Document text too long")
    splitter = RecursiveCharacterTextSplitter(chunk_size=650, chunk_overlap=100)
    chunks = [(p, c) for p, t in pages for c in splitter.split_text(t) if c.strip()]
    if not chunks or len(chunks) > 400:
        raise ValueError("No extractable text or too many chunks")
    return chunks


def ingest(db, org, name, chunks):
    ident = str(uuid4())
    vectors = [validate_vector(v) for v in encoder().embed_documents([t for _, t in chunks])]
    if len(vectors) != len(chunks):
        raise ValueError("Embedding count mismatch")
    db.add_all(
        [
            KnowledgeChunk(
                organization_id=org, document_id=ident, source=name, page=p, text=t, embedding=v
            )
            for (p, t), v in zip(chunks, vectors)
        ]
    )
    db.commit()
    return {"document_id": ident, "chunks": len(chunks)}


def retrieve(db, org, query, limit=4):
    distance = KnowledgeChunk.embedding.cosine_distance(list(query_embedding(query)))
    rows = db.execute(
        select(KnowledgeChunk, distance.label("distance"))
        .where(KnowledgeChunk.organization_id == org)
        .order_by(distance)
        .limit(limit)
    )
    return [
        {
            "source": c.source,
            "page": c.page,
            "chunk_id": c.id,
            "text": c.text,
            "similarity": round(1 - float(d), 4),
        }
        for c, d in rows
        if d is not None and d <= 0.65
    ]
