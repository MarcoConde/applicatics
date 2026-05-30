from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.proyecto import Proyecto
from app.models.tarea import Tarea
from app.models.incidencia import Incidencia
from app.models.prediccion import PrediccionRL
from app.utils.deps import get_usuario_actual
from datetime import date

router = APIRouter(prefix="/reportes", tags=["Reportes"])


@router.get("/resumen")
def resumen_general(
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    """Dashboard principal — KPIs globales"""
    proyectos = db.query(Proyecto).all()
    tareas    = db.query(Tarea).all()

    # Calcular avance promedio por proyecto
    avance_por_proyecto = []
    for p in proyectos:
        tareas_p = [t for t in tareas if t.proyecto_id == p.id]
        avance = (
            round(sum(t.avance_pct for t in tareas_p) / len(tareas_p))
            if tareas_p else 0
        )
        avance_por_proyecto.append({"nombre": p.titulo, "avance": avance})

    # Distribucion de estados
    estados = {}
    for p in proyectos:
        estados[p.estado] = estados.get(p.estado, 0) + 1
    distribucion = [{"estado": k, "cantidad": v} for k, v in estados.items()]

    # Tareas retrasadas
    hoy = date.today()
    retrasadas = sum(
        1 for t in tareas
        if t.fecha_limite and t.fecha_limite < hoy
        and t.estado != "completado"
    )

    # Ultima prediccion de cada proyecto
    proyectos_recientes = []
    for p in proyectos[-5:]:
        pred = db.query(PrediccionRL).filter(
            PrediccionRL.proyecto_id == p.id
        ).order_by(PrediccionRL.id.desc()).first()

        proyectos_recientes.append({
            "id":           p.id,
            "titulo":       p.titulo,
            "estado":       p.estado,
            "avance":       next((a["avance"] for a in avance_por_proyecto
                                  if a["nombre"] == p.titulo), 0),
            "fecha_fin_plan": p.fecha_fin_plan.isoformat()
                              if p.fecha_fin_plan else None,
            "nivel_riesgo": pred.nivel_riesgo if pred else None,
        })

    return {
        "total_proyectos":       len(proyectos),
        "proyectos_en_progreso": sum(1 for p in proyectos
                                     if p.estado == "en_progreso"),
        "total_tareas":          len(tareas),
        "tareas_retrasadas":     retrasadas,
        "incidencias_abiertas":  db.query(Incidencia).filter(
                                     Incidencia.estado == "abierta").count(),
        "proyectos_riesgo_alto": db.query(PrediccionRL).filter(
                                     PrediccionRL.nivel_riesgo == "alto").count(),
        "proyectos_recientes":   proyectos_recientes,
        "distribucion_estados":  distribucion,
        "avance_por_proyecto":   avance_por_proyecto,
    }