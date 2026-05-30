from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.proyecto import Proyecto, ProyectoDesarrollador
from app.models.usuario import Usuario
from app.schemas.proyecto import (ProyectoCrear, ProyectoActualizar,
                                   ProyectoRespuesta, AsignarDesarrollador)
from app.utils.deps import get_usuario_actual, admin_o_jefe, solo_admin
from app.utils.audit import registrar_log

router = APIRouter(prefix="/proyectos", tags=["Proyectos"])


@router.get("", response_model=List[ProyectoRespuesta])
def listar_proyectos(
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    """Lista proyectos segun el rol del usuario"""
    if usuario.rol in ["admin", "analista", "invitado"]:
        return db.query(Proyecto).all()
    if usuario.rol == "jefe":
        return db.query(Proyecto).filter(
            Proyecto.jefe_id == usuario.id).all()
    # Desarrollador — solo sus proyectos asignados
    asignaciones = db.query(ProyectoDesarrollador).filter(
        ProyectoDesarrollador.usuario_id == usuario.id).all()
    ids = [a.proyecto_id for a in asignaciones]
    return db.query(Proyecto).filter(Proyecto.id.in_(ids)).all()


@router.post("", response_model=ProyectoRespuesta,
             status_code=status.HTTP_201_CREATED)
def crear_proyecto(
    datos: ProyectoCrear,
    db: Session = Depends(get_db),
    usuario=Depends(admin_o_jefe),
):
    proyecto = Proyecto(
        titulo=datos.titulo,
        descripcion=datos.descripcion,
        fecha_inicio=datos.fecha_inicio,
        fecha_fin_plan=datos.fecha_fin_plan,
        estado=datos.estado,
        presupuesto=datos.presupuesto,
        jefe_id=usuario.id,
    )
    db.add(proyecto)
    db.commit()
    db.refresh(proyecto)

    # Asignar desarrolladores si se especificaron
    for dev_id in (datos.desarrolladores_ids or []):
        asig = ProyectoDesarrollador(
            proyecto_id=proyecto.id,
            usuario_id=dev_id,
        )
        db.add(asig)
    db.commit()

    registrar_log(db, "CREAR_PROYECTO", usuario.id, "proyectos",
                  proyecto.id, proyecto.titulo)
    return proyecto


@router.get("/{proyecto_id}", response_model=ProyectoRespuesta)
def obtener_proyecto(
    proyecto_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_usuario_actual),
):
    p = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not p:
        raise HTTPException(404, "Proyecto no encontrado")
    return p


@router.put("/{proyecto_id}", response_model=ProyectoRespuesta)
def actualizar_proyecto(
    proyecto_id: int,
    datos: ProyectoActualizar,
    db: Session = Depends(get_db),
    usuario=Depends(admin_o_jefe),
):
    p = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not p:
        raise HTTPException(404, "Proyecto no encontrado")

    for campo, valor in datos.dict(exclude_none=True).items():
        setattr(p, campo, valor)
    db.commit()
    db.refresh(p)
    registrar_log(db, "ACTUALIZAR_PROYECTO", usuario.id, "proyectos", p.id)
    return p


@router.delete("/{proyecto_id}")
def eliminar_proyecto(
    proyecto_id: int,
    db: Session = Depends(get_db),
    usuario=Depends(admin_o_jefe),
):
    p = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not p:
        raise HTTPException(404, "Proyecto no encontrado")
    db.delete(p)
    db.commit()
    registrar_log(db, "ELIMINAR_PROYECTO", usuario.id, "proyectos", proyecto_id)
    return {"mensaje": "Proyecto eliminado"}


@router.get("/{proyecto_id}/desarrolladores")
def listar_desarrolladores(
    proyecto_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_usuario_actual),
):
    asigs = db.query(ProyectoDesarrollador).filter(
        ProyectoDesarrollador.proyecto_id == proyecto_id).all()
    ids = [a.usuario_id for a in asigs]
    return db.query(Usuario).filter(Usuario.id.in_(ids)).all()


@router.post("/{proyecto_id}/desarrolladores")
def asignar_desarrollador(
    proyecto_id: int,
    datos: AsignarDesarrollador,
    db: Session = Depends(get_db),
    usuario=Depends(admin_o_jefe),
):
    existe = db.query(ProyectoDesarrollador).filter(
        ProyectoDesarrollador.proyecto_id == proyecto_id,
        ProyectoDesarrollador.usuario_id == datos.usuario_id,
    ).first()

    if existe:
        raise HTTPException(400, "El desarrollador ya esta asignado")

    asig = ProyectoDesarrollador(
        proyecto_id=proyecto_id,
        usuario_id=datos.usuario_id,
    )
    db.add(asig)
    db.commit()
    registrar_log(db, "ASIGNAR_DESARROLLADOR", usuario.id, "proyectos",
                  proyecto_id, f"Dev ID: {datos.usuario_id}")
    return {"mensaje": "Desarrollador asignado correctamente"}


@router.delete("/{proyecto_id}/desarrolladores/{usuario_id}")
def quitar_desarrollador(
    proyecto_id: int,
    usuario_id: int,
    db: Session = Depends(get_db),
    _=Depends(admin_o_jefe),
):
    asig = db.query(ProyectoDesarrollador).filter(
        ProyectoDesarrollador.proyecto_id == proyecto_id,
        ProyectoDesarrollador.usuario_id == usuario_id,
    ).first()
    if not asig:
        raise HTTPException(404, "Asignacion no encontrada")
    db.delete(asig)
    db.commit()
    return {"mensaje": "Desarrollador removido del proyecto"}