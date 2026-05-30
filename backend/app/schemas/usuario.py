from pydantic import BaseModel, EmailStr, validator
from typing import Optional
from datetime import datetime


class UsuarioBase(BaseModel):
    nombre_completo: str
    email: EmailStr
    rol: str = "desarrollador"
    telefono: Optional[str] = None
    direccion: Optional[str] = None
    estado_civil: Optional[str] = None
    genero: Optional[str] = None


class UsuarioCrear(UsuarioBase):
    password: str

    @validator("password")
    def password_minimo(cls, v):
        if len(v) < 6:
            raise ValueError("La contraseña debe tener minimo 6 caracteres")
        return v

    @validator("rol")
    def rol_valido(cls, v):
        roles = ["admin", "jefe", "desarrollador", "analista", "invitado"]
        if v not in roles:
            raise ValueError(f"Rol invalido. Opciones: {', '.join(roles)}")
        return v


class UsuarioActualizar(BaseModel):
    nombre_completo: Optional[str] = None
    telefono: Optional[str] = None
    direccion: Optional[str] = None
    estado_civil: Optional[str] = None
    genero: Optional[str] = None
    foto_url: Optional[str] = None
    rol: Optional[str] = None
    activo: Optional[bool] = None


class UsuarioRespuesta(UsuarioBase):
    id: int
    foto_url: Optional[str] = None
    primer_login: bool
    activo: bool
    creado_en: datetime

    class Config:
        orm_mode = True


class CambiarPassword(BaseModel):
    password_actual: str
    password_nuevo: str

    @validator("password_nuevo")
    def password_seguro(cls, v):
        if len(v) < 8:
            raise ValueError("Minimo 8 caracteres")
        if not any(c.isupper() for c in v):
            raise ValueError("Debe incluir al menos una mayuscula")
        if not any(c.isdigit() for c in v):
            raise ValueError("Debe incluir al menos un numero")
        return v