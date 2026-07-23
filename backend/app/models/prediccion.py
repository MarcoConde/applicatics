from sqlalchemy import (Column, Integer, Float,
                        String, DateTime, Text, ForeignKey)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class PrediccionRL(Base):
    __tablename__ = "predicciones_rl"

    id             = Column(Integer, primary_key=True, index=True)
    proyecto_id    = Column(Integer, ForeignKey("proyectos.id"), nullable=False)
    usuario_id     = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    prob_retraso   = Column(Float,   nullable=False)
    nivel_riesgo   = Column(String(20), nullable=False)
    features_json  = Column(Text,    nullable=True)
    calculado_en   = Column(DateTime(timezone=True), server_default=func.now())

    # Relaciones
    proyecto = relationship("Proyecto", back_populates="predicciones")
    usuario  = relationship("Usuario")
