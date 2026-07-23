from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import os, shutil, uuid
from app.database import get_db
from app.models.usuario import Usuario
from app.schemas.usuario import (UsuarioCrear, UsuarioActualizar,
                                  UsuarioRespuesta)
from app.utils.security import hashear_password
from app.utils.deps import get_usuario_actual, solo_admin
from app.utils.audit import registrar_log
from app.config import settings

router = APIRouter(prefix="/usuarios", tags=["Usuarios"])


@router.get("/me", response_model=UsuarioRespuesta)
def obtener_perfil(usuario=Depends(get_usuario_actual)):
    """Retorna el perfil del usuario autenticado"""
    return usuario


@router.put("/me/perfil", response_model=UsuarioRespuesta)
def actualizar_perfil(
    datos: UsuarioActualizar,
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    """Actualiza datos del perfil propio"""
    campos = ["nombre_completo", "telefono", "direccion",
              "estado_civil", "genero", "foto_url"]
    for campo in campos:
        valor = getattr(datos, campo, None)
        if valor is not None:
            setattr(usuario, campo, valor)
    db.commit()
    db.refresh(usuario)
    registrar_log(db, "ACTUALIZAR_PERFIL", usuario.id, "usuarios", usuario.id)
    return usuario


@router.post("/me/foto")
def subir_foto(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    """Sube foto de perfil del usuario"""
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["jpg", "jpeg", "png", "webp"]:
        raise HTTPException(400, "Formato no permitido. Usa JPG o PNG")

    nombre = f"foto_{usuario.id}_{uuid.uuid4().hex[:8]}.{ext}"
    ruta = os.path.join(settings.UPLOAD_DIR, "fotos", nombre)
    os.makedirs(os.path.dirname(ruta), exist_ok=True)

    with open(ruta, "wb") as f:
        shutil.copyfileobj(file.file, f)

    usuario.foto_url = f"/uploads/fotos/{nombre}"
    db.commit()
    return {"foto_url": usuario.foto_url}


@router.get("", response_model=List[UsuarioRespuesta])
def listar_usuarios(
    db: Session = Depends(get_db),
    _=Depends(solo_admin),
):
    """Lista todos los usuarios del sistema — solo admin"""
    return db.query(Usuario).order_by(Usuario.id).all()


@router.post("", response_model=UsuarioRespuesta,
             status_code=status.HTTP_201_CREATED)
def crear_usuario(
    datos: UsuarioCrear,
    db: Session = Depends(get_db),
    admin=Depends(solo_admin),
):
    """Crea un usuario nuevo — solo admin"""
    if db.query(Usuario).filter(Usuario.email == datos.email).first():
        raise HTTPException(400, "El correo ya esta registrado")

    usuario = Usuario(
        nombre_completo=datos.nombre_completo,
        email=datos.email,
        password_hash=hashear_password(datos.password),
        rol=datos.rol,
        telefono=datos.telefono,
        direccion=datos.direccion,
        estado_civil=datos.estado_civil,
        genero=datos.genero,
        primer_login=True,
    )
    db.add(usuario)
    db.commit()
    db.refresh(usuario)
    registrar_log(db, "CREAR_USUARIO", admin.id, "usuarios",
                  usuario.id, f"Creado: {usuario.email}")
    return usuario


@router.get("/{usuario_id}", response_model=UsuarioRespuesta)
def obtener_usuario(
    usuario_id: int,
    db: Session = Depends(get_db),
    _=Depends(solo_admin),
):
    u = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if not u:
        raise HTTPException(404, "Usuario no encontrado")
    return u


@router.put("/{usuario_id}", response_model=UsuarioRespuesta)
def actualizar_usuario(
    usuario_id: int,
    datos: UsuarioActualizar,
    db: Session = Depends(get_db),
    admin=Depends(solo_admin),
):
    u = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if not u:
        raise HTTPException(404, "Usuario no encontrado")

    for campo, valor in datos.dict(exclude_none=True).items():
        setattr(u, campo, valor)

    db.commit()
    db.refresh(u)
    registrar_log(db, "ACTUALIZAR_USUARIO", admin.id, "usuarios", u.id)
    return u


@router.delete("/{usuario_id}")
def eliminar_usuario(
    usuario_id: int,
    db: Session = Depends(get_db),
    admin=Depends(solo_admin),
):
    u = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if not u:
        raise HTTPException(404, "Usuario no encontrado")
    u.activo = False
    db.commit()
    registrar_log(db, "ELIMINAR_USUARIO", admin.id, "usuarios", u.id)
    return {"mensaje": "Usuario desactivado"}