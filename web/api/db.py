"""PostgreSQL connection pool. Owned by issue #6.

The connection string comes from the DATABASE_URL environment variable (set in the Render settings,
never in the repo). Without it the service still starts, so the model can be tested before the database exists.
"""
import os
from contextlib import contextmanager

from deps import ApiError

_pool = None


def init_pool():
    """Open the pool at startup. Does not wait for the database, so a slow database cannot block startup."""
    global _pool
    url = os.getenv("DATABASE_URL")
    if not url:
        return None
    from psycopg.rows import dict_row
    from psycopg_pool import ConnectionPool

    _pool = ConnectionPool(url, min_size=1, max_size=5, open=False, kwargs={"row_factory": dict_row})
    _pool.open(wait=False)
    return _pool


def close_pool():
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


@contextmanager
def get_conn():
    """`with get_conn() as conn:` gives a connection that commits on success and rolls back on error."""
    if _pool is None:
        raise ApiError(503, "database_unavailable", "The database is not configured.")
    with _pool.connection() as conn:
        yield conn


def status() -> str:
    """'not_configured', 'ok' or 'error', for the health check."""
    if _pool is None:
        return "not_configured"
    try:
        with _pool.connection(timeout=3) as conn:
            conn.execute("SELECT 1")
        return "ok"
    except Exception:
        return "error"
