from app.core.database import engine
from sqlalchemy import text
with engine.connect() as conn:
    dimension = conn.execute(text("SELECT format_type(atttypid,atttypmod) FROM pg_attribute WHERE attrelid=to_regclass('knowledge_chunks') AND attname='embedding'")).scalar()
    if dimension not in (None, 'vector(768)'):
        raise SystemExit('Existing incompatible knowledge vectors; stop and inspect')
