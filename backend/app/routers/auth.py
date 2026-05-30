from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.usuario import Usuario
from app.schemas.auth import Token
from app.schemas.usuario import CambiarPassword, UsuarioRespuesta
from app.utils.security import (verificar_password, hashear_password,
                                 crear_token)
from app.utils.deps import get_usuario_actual
from app.utils.audit import registrar_log

router = APIRouter(prefix="/auth", tags=["Autenticacion"])


@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Inicia sesion y retorna JWT"""
    usuario = db.query(Usuario).filter(
        Usuario.email == form_data.username,
        Usuario.activo == True,
    ).first()

    if not usuario or not verificar_password(form_data.password,
                                              usuario.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas",
        )

    token = crear_token({"sub": str(usuario.id), "rol": usuario.rol})

    registrar_log(
        db, accion="LOGIN", usuario_id=usuario.id,
        detalle=f"Login exitoso: {usuario.email}",
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "usuario": usuario,
    }


@router.post("/cambiar-password")
def cambiar_password(
    datos: CambiarPassword,
    db: Session = Depends(get_db),
    usuario_actual: Usuario = Depends(get_usuario_actual),
):
    """Cambia la contrasena del usuario autenticado"""
    if not verificar_password(datos.password_actual,
                               usuario_actual.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contrasena actual es incorrecta",
        )

    usuario_actual.password_hash = hashear_password(datos.password_nuevo)
    usuario_actual.primer_login = False
    db.commit()

    registrar_log(
        db, accion="CAMBIO_PASSWORD",
        usuario_id=usuario_actual.id,
        detalle="Contrasena actualizada",
    )

    return {"mensaje": "Contrasena actualizada correctamente"}