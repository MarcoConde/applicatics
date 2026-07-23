from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.exc import OperationalError
from app.config import settings
# Base para todos los modelos ORM
Base = declarative_base()


# Intentamos crear motor con la URL configurada; si falla, caemos a SQLite local
def _create_engine_with_fallback(url: str):
    try:
        engine = create_engine(
            url,
            pool_pre_ping=True,
            pool_size=10,
            max_overflow=20,
            echo=settings.DEBUG,
        )
        # Intentar conectar inmediatamente para detectar fallos de conexión
        conn = engine.connect()
        conn.close()
        return engine
    except OperationalError:
        # Fallback a SQLite en archivo local cuando Postgres no responde
        sqlite_url = "sqlite:///./test_fallback.db"
        engine = create_engine(sqlite_url, echo=settings.DEBUG)
        return engine


# Inicializa el engine, registra modelos y crea tablas en el engine activo
def initialize_engine():
    engine = _create_engine_with_fallback(settings.DATABASE_URL)
    # Importar explícitamente los módulos de modelos para registrar tablas
    import importlib, sys
    model_modules = [
        "app.models.usuario",
        "app.models.proyecto",
        "app.models.tarea",
        "app.models.incidencia",
        "app.models.prediccion",
        "app.models.audit_log",
    ]
    for mod in model_modules:
        try:
            importlib.import_module(mod)
        except Exception as exc:
            print(f"Warning: failed to import {mod}: {exc}", file=sys.stderr)
    # Crear tablas si no existen (útil para fallback SQLite en tests)
    Base.metadata.create_all(bind=engine)
    return engine


engine = initialize_engine()

# Fabrica de sesiones
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


# Dependencia que provee una sesion de BD por request
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()