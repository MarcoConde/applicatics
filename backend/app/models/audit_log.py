from sqlalchemy import (Column, Integer, String,
                        DateTime, Text, ForeignKey)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class AuditLog(Base):
    __tablename__ = "audit_log"

    id         = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"), nullable=True)
    accion     = Column(String(100), nullable=False)
    tabla      = Column(String(100), nullable=True)
    registro_id= Column(Integer,     nullable=True)
    detalle    = Column(Text,        nullable=True)
    ip         = Column(String(50),  nullable=True)
    fecha      = Column(DateTime(timezone=True), server_default=func.now())

    # Relaciones
    usuario = relationship("Usuario", back_populates="logs")