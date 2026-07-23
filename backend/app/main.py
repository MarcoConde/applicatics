from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from app.config import settings
from app.database import engine, Base
from app.utils.security import hashear_password

# Importar todos los modelos para que SQLAlchemy los registre
from app.models import usuario, proyecto, tarea, incidencia, prediccion, audit_log

# Importar routers
from app.routers import auth, usuarios, proyectos, tareas, incidencias, reportes, prediccion


def crear_tablas_y_admin():
    """Crea las tablas y el usuario administrador inicial"""
    Base.metadata.create_all(bind=engine)
    # Durante la ejecucion de tests evitamos crear/insertar el admin
    import os
    if os.getenv("PYTEST_CURRENT_TEST") or settings.ENVIRONMENT == "test":
        return

    from app.database import SessionLocal
    from app.models.usuario import Usuario

    db = SessionLocal()
    try:
        admin = db.query(Usuario).filter(
            Usuario.email == settings.FIRST_ADMIN_EMAIL
        ).first()

        if not admin:
            admin = Usuario(
                nombre_completo="Administrador del Sistema",
                email=settings.FIRST_ADMIN_EMAIL,
                password_hash=hashear_password(settings.FIRST_ADMIN_PASSWORD),
                rol="admin",
                primer_login=False,
                activo=True,
            )
            db.add(admin)
            db.commit()
            print(f"Admin creado: {settings.FIRST_ADMIN_EMAIL}")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Se ejecuta al iniciar el servidor"""
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(f"{settings.UPLOAD_DIR}/fotos", exist_ok=True)
    os.makedirs(f"{settings.UPLOAD_DIR}/tareas", exist_ok=True)
    crear_tablas_y_admin()
    yield


# Crear la aplicacion FastAPI
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Sistema de Administracion de Proyectos con Prediccion RL",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Servir archivos estaticos (fotos y adjuntos)
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Registrar todos los routers
app.include_router(auth.router)
app.include_router(usuarios.router)
app.include_router(proyectos.router)
app.include_router(tareas.router)
app.include_router(incidencias.router)
app.include_router(reportes.router)
app.include_router(prediccion.router)


@app.get("/")
def raiz():
    return {
        "sistema": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs":    "/docs",
        "estado":  "activo",
    }


@app.get("/health")
def health_check():
    return {"status": "ok"}