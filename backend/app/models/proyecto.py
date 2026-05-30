from sqlalchemy import (Column, Integer, String, Date,
                        DateTime, Text, ForeignKey, Float)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Proyecto(Base):
    __tablename__ = "proyectos"

    id             = Column(Integer, primary_key=True, index=True)
    titulo         = Column(String(200), nullable=False)
    descripcion    = Column(Text, nullable=True)
    fecha_inicio   = Column(Date, nullable=False)
    fecha_fin_plan = Column(Date, nullable=False)
    fecha_fin_real = Column(Date, nullable=True)
    estado         = Column(String(50), default="planificacion")
    presupuesto    = Column(Float, nullable=True)
    jefe_id        = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    creado_en      = Column(DateTime(timezone=True), server_default=func.now())
    actualizado_en = Column(DateTime(timezone=True), onupdate=func.now())

    # Relaciones
    jefe           = relationship("Usuario", back_populates="proyectos_dirigidos",
                                  foreign_keys=[jefe_id])
    desarrolladores= relationship("ProyectoDesarrollador",
                                  back_populates="proyecto")
    tareas         = relationship("Tarea", back_populates="proyecto")
    incidencias    = relationship("Incidencia", back_populates="proyecto")
    predicciones   = relationship("PrediccionRL", back_populates="proyecto")


class ProyectoDesarrollador(Base):
    """Tabla intermedia N:N entre Proyecto y Usuario (desarrollador)"""
    __tablename__ = "proyecto_desarrollador"

    proyecto_id  = Column(Integer, ForeignKey("proyectos.id"),
                          primary_key=True)
    usuario_id   = Column(Integer, ForeignKey("usuarios.id"),
                          primary_key=True)
    asignado_en  = Column(DateTime(timezone=True), server_default=func.now())

    # Relaciones
    proyecto = relationship("Proyecto", back_populates="desarrolladores")
    usuario  = relationship("Usuario",  back_populates="proyectos_asignados")