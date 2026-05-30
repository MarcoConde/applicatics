from sqlalchemy.orm import Session
from app.models.audit_log import AuditLog


def registrar_log(
    db: Session,
    accion: str,
    usuario_id: int = None,
    tabla: str = None,
    registro_id: int = None,
    detalle: str = None,
    ip: str = None,
):
    """Registra una accion en el log de auditoria"""
    log = AuditLog(
        usuario_id=usuario_id,
        accion=accion,
        tabla=tabla,
        registro_id=registro_id,
        detalle=detalle,
        ip=ip,
    )
    db.add(log)
    db.commit()