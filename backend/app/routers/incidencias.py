from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.incidencia import Incidencia
from app.schemas.incidencia import (IncidenciaCrear, IncidenciaActualizar,
                                     IncidenciaRespuesta)
from app.utils.deps import get_usuario_actual
from app.utils.audit import registrar_log

router = APIRouter(prefix="/incidencias", tags=["Incidencias"])


@router.get("", response_model=List[IncidenciaRespuesta])
def listar_incidencias(
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    if usuario.rol in ["admin", "analista"]:
        return db.query(Incidencia).all()
    if usuario.rol == "jefe":
        from app.models.proyecto import Proyecto
        ids = [p.id for p in db.query(Proyecto).filter(
            Proyecto.jefe_id == usuario.id).all()]
        return db.query(Incidencia).filter(
            Incidencia.proyecto_id.in_(ids)).all()
    return db.query(Incidencia).filter(
        Incidencia.reportado_por_id == usuario.id).all()


@router.get("/proyecto/{proyecto_id}", response_model=List[IncidenciaRespuesta])
def incidencias_por_proyecto(
    proyecto_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_usuario_actual),
):
    return db.query(Incidencia).filter(
        Incidencia.proyecto_id == proyecto_id).all()


@router.post("", response_model=IncidenciaRespuesta,
             status_code=status.HTTP_201_CREATED)
def crear_incidencia(
    datos: IncidenciaCrear,
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    inc = Incidencia(**datos.dict(), reportado_por_id=usuario.id)
    db.add(inc)
    db.commit()
    db.refresh(inc)
    registrar_log(db, "CREAR_INCIDENCIA", usuario.id, "incidencias",
                  inc.id, inc.titulo)
    return inc


@router.put("/{inc_id}", response_model=IncidenciaRespuesta)
def actualizar_incidencia(
    inc_id: int,
    datos: IncidenciaActualizar,
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    inc = db.query(Incidencia).filter(Incidencia.id == inc_id).first()
    if not inc:
        raise HTTPException(404, "Incidencia no encontrada")
    for campo, valor in datos.dict(exclude_none=True).items():
        setattr(inc, campo, valor)
    db.commit()
    db.refresh(inc)
    return inc