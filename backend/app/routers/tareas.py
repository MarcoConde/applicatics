from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import os, shutil, uuid
from app.database import get_db
from app.models.tarea import Tarea, Archivo
from app.schemas.tarea import TareaCrear, TareaActualizar, TareaRespuesta
from app.utils.deps import get_usuario_actual, admin_o_jefe
from app.utils.audit import registrar_log
from app.config import settings

router = APIRouter(prefix="/tareas", tags=["Tareas"])


@router.get("", response_model=List[TareaRespuesta])
def listar_tareas(
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    if usuario.rol in ["admin", "jefe", "analista"]:
        return db.query(Tarea).all()
    return db.query(Tarea).filter(
        Tarea.asignado_a_id == usuario.id).all()


@router.get("/proyecto/{proyecto_id}", response_model=List[TareaRespuesta])
def tareas_por_proyecto(
    proyecto_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_usuario_actual),
):
    return db.query(Tarea).filter(
        Tarea.proyecto_id == proyecto_id).all()


@router.post("", response_model=TareaRespuesta,
             status_code=status.HTTP_201_CREATED)
def crear_tarea(
    datos: TareaCrear,
    db: Session = Depends(get_db),
    usuario=Depends(admin_o_jefe),
):
    tarea = Tarea(**datos.dict())
    db.add(tarea)
    db.commit()
    db.refresh(tarea)
    registrar_log(db, "CREAR_TAREA", usuario.id, "tareas",
                  tarea.id, tarea.titulo)
    return tarea


@router.put("/{tarea_id}", response_model=TareaRespuesta)
def actualizar_tarea(
    tarea_id: int,
    datos: TareaActualizar,
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    tarea = db.query(Tarea).filter(Tarea.id == tarea_id).first()
    if not tarea:
        raise HTTPException(404, "Tarea no encontrada")

    for campo, valor in datos.dict(exclude_none=True).items():
        setattr(tarea, campo, valor)
    db.commit()
    db.refresh(tarea)
    registrar_log(db, "ACTUALIZAR_TAREA", usuario.id, "tareas", tarea_id)
    return tarea


@router.delete("/{tarea_id}")
def eliminar_tarea(
    tarea_id: int,
    db: Session = Depends(get_db),
    usuario=Depends(admin_o_jefe),
):
    tarea = db.query(Tarea).filter(Tarea.id == tarea_id).first()
    if not tarea:
        raise HTTPException(404, "Tarea no encontrada")
    db.delete(tarea)
    db.commit()
    return {"mensaje": "Tarea eliminada"}


@router.post("/{tarea_id}/archivos")
def subir_archivo(
    tarea_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    nombre = f"{uuid.uuid4().hex[:8]}_{file.filename}"
    ruta = os.path.join(settings.UPLOAD_DIR, "tareas", nombre)
    os.makedirs(os.path.dirname(ruta), exist_ok=True)

    with open(ruta, "wb") as f:
        shutil.copyfileobj(file.file, f)

    archivo = Archivo(
        tarea_id=tarea_id,
        subido_por=usuario.id,
        nombre=file.filename,
        url=f"/uploads/tareas/{nombre}",
    )
    db.add(archivo)
    db.commit()
    return {"mensaje": "Archivo subido", "url": archivo.url}