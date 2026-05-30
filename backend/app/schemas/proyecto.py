from pydantic import BaseModel, validator
from typing import Optional, List
from datetime import date, datetime


class ProyectoBase(BaseModel):
    titulo: str
    descripcion: Optional[str] = None
    fecha_inicio: date
    fecha_fin_plan: date
    estado: str = "planificacion"
    presupuesto: Optional[float] = None

    @validator("estado")
    def estado_valido(cls, v):
        estados = ["planificacion", "en_progreso", "pausado",
                   "completado", "cancelado"]
        if v not in estados:
            raise ValueError(f"Estado invalido: {v}")
        return v


class ProyectoCrear(ProyectoBase):
    desarrolladores_ids: Optional[List[int]] = []


class ProyectoActualizar(BaseModel):
    titulo: Optional[str] = None
    descripcion: Optional[str] = None
    fecha_inicio: Optional[date] = None
    fecha_fin_plan: Optional[date] = None
    fecha_fin_real: Optional[date] = None
    estado: Optional[str] = None
    presupuesto: Optional[float] = None


class ProyectoRespuesta(ProyectoBase):
    id: int
    jefe_id: int
    fecha_fin_real: Optional[date] = None
    creado_en: datetime

    class Config:
        orm_mode = True


class AsignarDesarrollador(BaseModel):
    usuario_id: int