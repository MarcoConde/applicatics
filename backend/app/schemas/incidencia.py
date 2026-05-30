from pydantic import BaseModel, validator
from typing import Optional
from datetime import datetime


class IncidenciaBase(BaseModel):
    titulo: str
    descripcion: Optional[str] = None
    proyecto_id: int
    severidad: str = "media"
    estado: str = "abierta"

    @validator("severidad")
    def severidad_valida(cls, v):
        if v not in ["baja", "media", "alta", "critica"]:
            raise ValueError("Severidad invalida")
        return v


class IncidenciaCrear(IncidenciaBase):
    pass


class IncidenciaActualizar(BaseModel):
    titulo: Optional[str] = None
    descripcion: Optional[str] = None
    severidad: Optional[str] = None
    estado: Optional[str] = None
    resolucion: Optional[str] = None


class IncidenciaRespuesta(IncidenciaBase):
    id: int
    reportado_por_id: int
    resolucion: Optional[str] = None
    creado_en: datetime

    class Config:
        orm_mode = True