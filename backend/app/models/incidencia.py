from sqlalchemy import (Column, Integer, String,
                        DateTime, Text, ForeignKey)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Incidencia(Base):
    __tablename__ = "incidencias"

    id              = Column(Integer, primary_key=True, index=True)
    proyecto_id     = Column(Integer, ForeignKey("proyectos.id"), nullable=False)
    reportado_por_id= Column(Integer, ForeignKey("usuarios.id"),  nullable=False)
    titulo          = Column(String(200), nullable=False)
    descripcion     = Column(Text, nullable=True)
    severidad       = Column(String(20), default="media")
    estado          = Column(String(50), default="abierta")
    resolucion      = Column(Text, nullable=True)
    creado_en       = Column(DateTime(timezone=True), server_default=func.now())
    resuelto_en     = Column(DateTime(timezone=True), nullable=True)

    # Relaciones
    proyecto      = relationship("Proyecto",  back_populates="incidencias")
    reportado_por = relationship("Usuario",   back_populates="incidencias",
                                 foreign_keys=[reportado_por_id])