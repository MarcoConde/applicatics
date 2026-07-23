from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import get_db
from app.utils.security import decodificar_token
from app.models.usuario import Usuario

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def get_usuario_actual(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> Usuario:
    """Obtiene el usuario autenticado desde el JWT"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token invalido o expirado",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decodificar_token(token)
    if payload is None:
        raise credentials_exception

    usuario_id: int = payload.get("sub")
    if usuario_id is None:
        raise credentials_exception

    usuario = db.query(Usuario).filter(
        Usuario.id == int(usuario_id),
        Usuario.activo == True,
    ).first()

    if usuario is None:
        raise credentials_exception

    return usuario


def require_roles(*roles: str):
    """Decorador que verifica que el usuario tenga uno de los roles permitidos"""
    allowed_roles = [str(role) for role in roles]

    def verificar(usuario: Usuario = Depends(get_usuario_actual)):
        if usuario.rol not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Acceso denegado. Se requiere rol: {', '.join(allowed_roles)}",
            )
        return usuario

    return verificar


# Dependencias de roles predefinidas
def solo_admin(u=Depends(require_roles("admin"))):
    return u

def admin_o_jefe(u=Depends(require_roles("admin", "jefe"))):
    return u

def cualquier_rol(u=Depends(get_usuario_actual)):
    return u