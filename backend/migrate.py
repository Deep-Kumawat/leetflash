from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine


def ensure_columns(engine: Engine) -> None:
    inspector = inspect(engine)

    if "flashcards" in inspector.get_table_names():
        columns = {col["name"] for col in inspector.get_columns("flashcards")}
        if "leetcode_slug" not in columns:
            with engine.begin() as conn:
                conn.execute(
                    text("ALTER TABLE flashcards ADD COLUMN leetcode_slug VARCHAR(255)")
                )
