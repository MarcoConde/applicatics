from sqlalchemy import (Column, Integer, String, Date,
                        DateTime, Text, ForeignKey)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Tarea(Base):
    __tablename__ = "tareas"

    id             = Column(Integer, primary_key=True, index=True)
    proyecto_id    = Column(Integer, ForeignKey("proyectos.id"), nullable=False)
    asignado_a_id  = Column(Integer, ForeignKey("usuarios.id"),  nullable=True)
    titulo         = Column(String(200), nullable=False)
    descripcion    = Column(Text, nullable=True)
    avance_pct     = Column(Integer, default=0)
    estado         = Column(String(50), default="pendiente")
    prioridad      = Column(String(20), default="media")
    fecha_inicio   = Column(Date, nullable=True)
    fecha_limite   = Column(Date, nullable=True)
    creado_en      = Column(DateTime(timezone=True), server_default=func.now())
    actualizado_en = Column(DateTime(timezone=True), onupdate=func.now())

    # Relaciones
    proyecto    = relationship("Proyecto", back_populates="tareas")
    asignado_a  = relationship("Usuario",  back_populates="tareas_asignadas",
                               foreign_keys=[asignado_a_id])
    archivos    = relationship("Archivo",  back_populates="tarea")


class Archivo(Base):
    __tablename__ = "archivos"

    id          = Column(Integer, primary_key=True, index=True)
    tarea_id    = Column(Integer, ForeignKey("tareas.id"), nullable=False)
    subido_por  = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    nombre      = Column(String(255), nullable=False)
    url         = Column(String(500), nullable=False)
    tamanio_kb  = Column(Integer, nullable=True)
    creado_en   = Column(DateTime(timezone=True), server_default=func.now())

    # Relaciones
    tarea = relationship("Tarea", back_populates="archivos")