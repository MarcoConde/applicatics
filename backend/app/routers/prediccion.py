import os
import json
import shutil
import joblib
import numpy as np
import pandas as pd
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.database import get_db
from app.utils.deps import require_roles, get_usuario_actual
from app.models.proyecto import Proyecto
from app.models.tarea import Tarea
from app.models.incidencia import Incidencia
from app.models.prediccion import PrediccionRL

router = APIRouter(tags=["Prediccion RL"])

DIRECTORIO_ML = os.path.join(os.path.dirname(__file__), "..", "ml")
RUTA_MODELO   = os.path.abspath(os.path.join(DIRECTORIO_ML, "modelo_rl.pkl"))
RUTA_SCALER   = os.path.abspath(os.path.join(DIRECTORIO_ML, "scaler_rl.pkl"))
RUTA_FEATURES = os.path.abspath(os.path.join(DIRECTORIO_ML, "features_rl.pkl"))
RUTA_CSV      = os.path.abspath(os.path.join(DIRECTORIO_ML, "dataset_real.csv"))

FEATURES = [
    "avance_pct", "dias_transcurridos", "dias_totales",
    "tareas_total", "tareas_completadas", "tareas_retrasadas",
    "incidencias_abiertas", "avance_esperado", "diferencia_avance",
]


def _cargar_modelo():
    if not os.path.exists(RUTA_MODELO):
        raise HTTPException(
            status_code=503,
            detail="Modelo RL no disponible. Carga un CSV de entrenamiento primero."
        )
    return joblib.load(RUTA_MODELO), joblib.load(RUTA_SCALER), joblib.load(RUTA_FEATURES)


def _nivel_riesgo(prob):
    if prob >= 0.65: return "alto"
    if prob >= 0.35: return "medio"
    return "bajo"


def _interpretacion(nivel, f):
    if nivel == "alto":
        return ("Factores de riesgo detectados: avance real (" + str(f["avance_pct"]) +
                "%) muy por debajo del esperado (" + str(f["avance_esperado"]) +
                "%), hay " + str(f["tareas_retrasadas"]) + " tareas fuera de fecha y " +
                str(f["incidencias_abiertas"]) + " incidencias pendientes.")
    if nivel == "medio":
        return ("Riesgo moderado: avance " + str(f["avance_pct"]) +
                "% vs " + str(f["avance_esperado"]) + "% esperado. " +
                str(f["tareas_retrasadas"]) + " tarea(s) retrasada(s). Se recomienda revision semanal.")
    return ("El proyecto avanza correctamente. Avance " + str(f["avance_pct"]) +
            "% vs " + str(f["avance_esperado"]) + "% esperado. Sin problemas criticos.")


def _recomendaciones(nivel, f):
    if nivel == "alto":
        return [
            "Convocar reunion de emergencia con el equipo.",
            "Reasignar recursos a las " + str(f["tareas_retrasadas"]) + " tareas retrasadas.",
            "Resolver las " + str(f["incidencias_abiertas"]) + " incidencias abiertas urgentemente.",
            "Revisar y renegociar el cronograma con el cliente.",
            "Implementar seguimiento diario del avance.",
        ]
    if nivel == "medio":
        return [
            "Programar revision semanal del cronograma.",
            "Priorizar resolucion de tareas retrasadas.",
            "Monitorear las " + str(f["incidencias_abiertas"]) + " incidencias abiertas.",
            "Evaluar si se necesita apoyo adicional en el equipo.",
        ]
    return [
        "Mantener el ritmo actual de trabajo.",
        "Continuar con las reuniones de seguimiento programadas.",
        "Documentar las buenas practicas aplicadas.",
    ]


def _calcular_features(proyecto_id, db):
    proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    tareas      = db.query(Tarea).filter(Tarea.proyecto_id == proyecto_id).all()
    incidencias = db.query(Incidencia).filter(
        Incidencia.proyecto_id == proyecto_id,
        Incidencia.estado.in_(["abierta", "en_proceso"])
    ).all()

    hoy    = datetime.now().date()
    inicio = proyecto.fecha_inicio
    fin    = proyecto.fecha_fin_plan

    dias_totales      = max((fin - inicio).days, 1) if fin and inicio else 90
    dias_transcurridos = min(max((hoy - inicio).days, 0), dias_totales) if inicio else 45

    tareas_total       = len(tareas)
    tareas_completadas = len([t for t in tareas if t.estado == "completado"])
    tareas_retrasadas  = len([t for t in tareas
                               if t.fecha_limite and t.fecha_limite < hoy
                               and t.estado != "completado"])
    incidencias_abiertas = len(incidencias)

    avance_pct      = (sum(t.avance_pct or 0 for t in tareas) / tareas_total
                       if tareas_total > 0 else 0)
    avance_esperado = round((dias_transcurridos / dias_totales) * 100, 2) if dias_totales > 0 else 0
    diferencia      = round(avance_pct - avance_esperado, 2)

    return {
        "avance_pct":           round(avance_pct),
        "dias_transcurridos":   dias_transcurridos,
        "dias_totales":         dias_totales,
        "tareas_total":         tareas_total,
        "tareas_completadas":   tareas_completadas,
        "tareas_retrasadas":    tareas_retrasadas,
        "incidencias_abiertas": incidencias_abiertas,
        "avance_esperado":      avance_esperado,
        "diferencia_avance":    diferencia,
    }, proyecto


@router.get("/prediccion/estado-modelo")
def estado_modelo(usuario=Depends(get_usuario_actual)):
    tiene_csv    = os.path.exists(RUTA_CSV)
    tiene_modelo = os.path.exists(RUTA_MODELO)
    n_muestras   = 0
    if tiene_csv:
        try:
            df = pd.read_csv(RUTA_CSV)
            n_muestras = len(df)
        except Exception:
            pass
    return {
        "modelo_entrenado":   tiene_modelo,
        "tiene_dataset_real": tiene_csv,
        "n_muestras":         n_muestras,
        "tipo_datos":         "real" if tiene_csv else "sin datos",
    }


@router.post("/prediccion/cargar-csv")
async def cargar_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    usuario=Depends(require_roles("admin", "jefe"))
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Solo se permiten archivos .csv")
    try:
        with open(RUTA_CSV, "wb") as f:
            shutil.copyfileobj(file.file, f)
        from app.ml.train import entrenar
        metricas = entrenar(RUTA_CSV)
        return {
            "mensaje":    "CSV cargado y modelo reentrenado correctamente",
            "archivo":    file.filename,
            "metricas":   metricas,
            "n_muestras": metricas.get("n_muestras", 0),
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/prediccion/reentrenar")
def reentrenar(
    db: Session = Depends(get_db),
    usuario=Depends(require_roles("admin", "jefe"))
):
    if not os.path.exists(RUTA_CSV):
        raise HTTPException(status_code=400, detail="No hay dataset cargado. Sube un CSV primero.")
    try:
        from app.ml.train import entrenar
        metricas = entrenar(RUTA_CSV)
        return {"mensaje": "Modelo reentrenado", "metricas": metricas}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/prediccion/{proyecto_id}/historial")
def historial(
    proyecto_id: int,
    db: Session = Depends(get_db),
    usuario=Depends(require_roles("admin", "jefe", "analista"))
):
    predicciones = db.query(PrediccionRL).filter(
        PrediccionRL.proyecto_id == proyecto_id
    ).order_by(PrediccionRL.calculado_en.desc()).limit(10).all()

    resultado = []
    for p in predicciones:
        try:
            features = json.loads(p.features_json) if p.features_json else {}
        except Exception:
            features = {}
        resultado.append({
            "id":           p.id,
            "porcentaje":   round(p.prob_retraso * 100),
            "nivel_riesgo": p.nivel_riesgo,
            "features":     features,
            "calculado_en": p.calculado_en.isoformat() if p.calculado_en else "",
        })
    return resultado


@router.get("/prediccion/{proyecto_id}")
def predecir(
    proyecto_id: int,
    db: Session = Depends(get_db),
    usuario=Depends(require_roles("admin", "jefe", "analista"))
):
    modelo, scaler, features = _cargar_modelo()
    features_dict, proyecto  = _calcular_features(proyecto_id, db)

    X        = np.array([[features_dict[f] for f in features]])
    X_scaled = scaler.transform(X)

    prob   = float(modelo.predict_proba(X_scaled)[0][1])
    nivel  = _nivel_riesgo(prob)
    pct    = round(prob * 100)

    pred = PrediccionRL(
        proyecto_id   = proyecto_id,
        usuario_id    = usuario.id,
        prob_retraso  = prob,
        nivel_riesgo  = nivel,
        features_json = json.dumps(features_dict),
        calculado_en  = datetime.now(),
    )
    db.add(pred)
    db.commit()

    return {
        "proyecto_id":     proyecto_id,
        "proyecto_titulo": proyecto.titulo,
        "prob_retraso":    round(prob, 4),
        "porcentaje":      pct,
        "nivel_riesgo":    nivel,
        "features":        features_dict,
        "interpretacion":  _interpretacion(nivel, features_dict),
        "recomendaciones": _recomendaciones(nivel, features_dict),
        "calculado_en":    datetime.now().isoformat(),
    }