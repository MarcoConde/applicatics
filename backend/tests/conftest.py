import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.database import Base, get_db
from app.utils.security import hashear_password
from app.models.usuario import Usuario

# Base de datos en memoria para pruebas
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


def override_get_db():
    """Reemplaza la BD de produccion con la BD de pruebas"""
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="function")
def db():
    """Crea tablas frescas para cada prueba"""
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    yield db
    db.close()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db):
    """Cliente HTTP para pruebas con BD limpia"""
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()


@pytest.fixture
def admin_user(db):
    """Crea un usuario administrador de prueba"""
    usuario = Usuario(
        nombre_completo="Admin Test",
        email="admin@test.com",
        password_hash=hashear_password("Admin1234*"),
        rol="admin",
        primer_login=False,
        activo=True,
    )
    db.add(usuario)
    db.commit()
    db.refresh(usuario)
    return usuario


@pytest.fixture
def jefe_user(db):
    """Crea un usuario jefe de proyecto de prueba"""
    usuario = Usuario(
        nombre_completo="Jefe Test",
        email="jefe@test.com",
        password_hash=hashear_password("Jefe1234*"),
        rol="jefe",
        primer_login=False,
        activo=True,
    )
    db.add(usuario)
    db.commit()
    db.refresh(usuario)
    return usuario


@pytest.fixture
def dev_user(db):
    """Crea un usuario desarrollador de prueba"""
    usuario = Usuario(
        nombre_completo="Dev Test",
        email="dev@test.com",
        password_hash=hashear_password("Dev1234*"),
        rol="desarrollador",
        primer_login=False,
        activo=True,
    )
    db.add(usuario)
    db.commit()
    db.refresh(usuario)
    return usuario


@pytest.fixture
def token_admin(client, admin_user):
    """Obtiene token JWT del administrador"""
    res = client.post("/auth/login", data={
        "username": "admin@test.com",
        "password": "Admin1234*",
    })
    return res.json()["access_token"]


@pytest.fixture
def token_jefe(client, jefe_user):
    """Obtiene token JWT del jefe"""
    res = client.post("/auth/login", data={
        "username": "jefe@test.com",
        "password": "Jefe1234*",
    })
    return res.json()["access_token"]


@pytest.fixture
def token_dev(client, dev_user):
    """Obtiene token JWT del desarrollador"""
    res = client.post("/auth/login", data={
        "username": "dev@test.com",
        "password": "Dev1234*",
    })
    return res.json()["access_token"]


def auth_headers(token: str) -> dict:
    """Helper para crear headers de autenticacion"""
    return {"Authorization": f"Bearer {token}"}