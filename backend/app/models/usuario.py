from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Usuario(Base):
    __tablename__ = "usuarios"

    id              = Column(Integer, primary_key=True, index=True)
    nombre_completo = Column(String(150), nullable=False)
    email           = Column(String(150), unique=True, index=True, nullable=False)
    password_hash   = Column(String(255), nullable=False)
    rol             = Column(String(50), nullable=False, default="desarrollador")
    telefono        = Column(String(20), nullable=True)
    direccion       = Column(String(255), nullable=True)
    estado_civil    = Column(String(50), nullable=True)
    genero          = Column(String(50), nullable=True)
    foto_url        = Column(String(500), nullable=True)
    primer_login    = Column(Boolean, default=True)
    activo          = Column(Boolean, default=True)
    creado_en       = Column(DateTime(timezone=True), server_default=func.now())
    actualizado_en  = Column(DateTime(timezone=True), onupdate=func.now())

    # Relaciones
    proyectos_dirigidos  = relationship("Proyecto", back_populates="jefe",
                                        foreign_keys="Proyecto.jefe_id")
    proyectos_asignados  = relationship("ProyectoDesarrollador",
                                        back_populates="usuario")
    tareas_asignadas     = relationship("Tarea", back_populates="asignado_a",
                                        foreign_keys="Tarea.asignado_a_id")
    incidencias          = relationship("Incidencia", back_populates="reportado_por")
    logs                 = relationship("AuditLog", back_populates="usuario")