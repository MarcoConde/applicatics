import importlib

import app.config as config_module
import app.database as database_module


def test_database_falls_back_to_sqlite_when_postgres_is_unavailable(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://postgres:secret@127.0.0.1:65432/applicatics_db")

    importlib.reload(config_module)
    importlib.reload(database_module)

    assert str(database_module.engine.url).startswith("sqlite")
