from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings

# Motor de conexion a PostgreSQL
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,       # Verifica conexion antes de usar
    pool_size=10,             # Conexiones simultaneas
    max_overflow=20,          # Conexiones extra permitidas
    echo=settings.DEBUG,      # Muestra SQL en consola (solo en desarrollo)
)

# Fabrica de sesiones
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

# Base para todos los modelos ORM
Base = declarative_base()


# Dependencia que provee una sesion de BD por request
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()