from functools import lru_cache


@lru_cache(maxsize=1)
def encoder():
    from langchain_google_genai import GoogleGenerativeAIEmbeddings
    from app.integrations.gemini import AISettings
    import os

    cfg = AISettings()
    if not cfg.GOOGLE_API_KEY:
        raise ValueError("GOOGLE_API_KEY missing")
    return GoogleGenerativeAIEmbeddings(
        model=os.getenv("GEMINI_EMBEDDING_MODEL", "models/gemini-embedding-001"),
        google_api_key=cfg.GOOGLE_API_KEY,
        output_dimensionality=768,
    )
