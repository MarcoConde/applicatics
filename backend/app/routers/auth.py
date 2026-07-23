from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.usuario import Usuario
from app.schemas.auth import Token
from app.schemas.usuario import CambiarPassword
from app.utils.security import (verificar_password, hashear_password, crear_token)
from app.utils.deps import get_usuario_actual
from app.utils.audit import registrar_log

router = APIRouter(prefix="/auth", tags=["Autenticacion"])


@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    # Paso 1: verificar si el email existe
    usuario = db.query(Usuario).filter(
        Usuario.email == form_data.username,
    ).first()

    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No existe una cuenta con este correo electronico",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Paso 2: verificar si la cuenta esta activa
    if not usuario.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tu cuenta esta desactivada. Contacta al administrador.",
        )

    # Paso 3: verificar la contrasena
    if not verificar_password(form_data.password, usuario.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="La contrasena ingresada es incorrecta",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = crear_token({"sub": str(usuario.id), "rol": usuario.rol})

    registrar_log(
        db, accion="LOGIN", usuario_id=usuario.id,
        detalle="Login exitoso: " + usuario.email,
    )

    return {
        "access_token": token,
        "token_type":   "bearer",
        "usuario":      usuario,
    }


@router.post("/cambiar-password")
def cambiar_password(
    datos: CambiarPassword,
    db: Session = Depends(get_db),
    usuario_actual: Usuario = Depends(get_usuario_actual),
):
    if not verificar_password(datos.password_actual, usuario_actual.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contrasena actual es incorrecta",
        )

    if len(datos.password_nuevo) < 8:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="La nueva contrasena debe tener al menos 8 caracteres",
        )

    usuario_actual.password_hash = hashear_password(datos.password_nuevo)
    usuario_actual.primer_login  = False
    db.commit()

    registrar_log(
        db, accion="CAMBIO_PASSWORD",
        usuario_id=usuario_actual.id,
        detalle="Contrasena actualizada",
    )

    return {"mensaje": "Contrasena actualizada correctamente"}