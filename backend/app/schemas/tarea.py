from pydantic import BaseModel, validator
from typing import Optional
from datetime import date, datetime


class TareaBase(BaseModel):
    titulo: str
    descripcion: Optional[str] = None
    proyecto_id: int
    asignado_a_id: Optional[int] = None
    avance_pct: int = 0
    estado: str = "pendiente"
    prioridad: str = "media"
    fecha_inicio: Optional[date] = None
    fecha_limite: Optional[date] = None

    @validator("avance_pct")
    def avance_rango(cls, v):
        if not 0 <= v <= 100:
            raise ValueError("El avance debe estar entre 0 y 100")
        return v


class TareaCrear(TareaBase):
    pass


class TareaActualizar(BaseModel):
    titulo: Optional[str] = None
    descripcion: Optional[str] = None
    asignado_a_id: Optional[int] = None
    avance_pct: Optional[int] = None
    estado: Optional[str] = None
    prioridad: Optional[str] = None
    fecha_limite: Optional[date] = None


class TareaRespuesta(TareaBase):
    id: int
    creado_en: datetime

    class Config:
        orm_mode = True