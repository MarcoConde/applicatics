import joblib
import numpy as np
import os
import shutil
from fastapi import UploadFile, File
from datetime import date
from sqlalchemy.orm import Session
from app.models.tarea import Tarea
from app.models.incidencia import Incidencia
from app.models.proyecto import Proyecto

RUTA_BASE     = os.path.dirname(__file__)
RUTA_MODELO   = os.path.join(RUTA_BASE, "modelo_rl.pkl")
RUTA_SCALER   = os.path.join(RUTA_BASE, "scaler_rl.pkl")
RUTA_FEATURES = os.path.join(RUTA_BASE, "features_rl.pkl")

_modelo   = None
_scaler   = None
_features = None


def cargar_modelo():
    global _modelo, _scaler, _features
    if _modelo is None:
        if not os.path.exists(RUTA_MODELO):
            raise FileNotFoundError(
                f"Modelo no encontrado en {RUTA_MODELO}. "
                "Ejecuta train.py primero."
            )
        _modelo   = joblib.load(RUTA_MODELO)
        _scaler   = joblib.load(RUTA_SCALER)
        _features = joblib.load(RUTA_FEATURES)
    return _modelo, _scaler, _features


def extraer_features(proyecto: Proyecto, db: Session) -> dict:
    hoy = date.today()

    dias_transcurridos = (hoy - proyecto.fecha_inicio).days if proyecto.fecha_inicio else 0
    dias_totales = (
        (proyecto.fecha_fin_plan - proyecto.fecha_inicio).days
        if proyecto.fecha_inicio and proyecto.fecha_fin_plan else 1
    )
    dias_totales = max(dias_totales, 1)

    avance_esperado = min((dias_transcurridos / dias_totales) * 100, 100)

    tareas = db.query(Tarea).filter(Tarea.proyecto_id == proyecto.id).all()
    tareas_total = len(tareas)

    if tareas_total > 0:
        tareas_completadas = sum(1 for t in tareas if t.estado == "completado")
        tareas_retrasadas = sum(
            1 for t in tareas
            if t.fecha_limite and t.fecha_limite < hoy
            and t.estado != "completado"
        )
        avance_pct = round(sum(t.avance_pct or 0 for t in tareas) / tareas_total)
    else:
        tareas_completadas = 0
        tareas_retrasadas  = 0
        avance_pct         = 0

    incidencias_abiertas = db.query(Incidencia).filter(
        Incidencia.proyecto_id == proyecto.id,
        Incidencia.estado == "abierta",
    ).count()

    diferencia_avance = round(avance_pct - avance_esperado, 2)

    return {
        "avance_pct":           avance_pct,
        "dias_transcurridos":   dias_transcurridos,
        "dias_totales":         dias_totales,
        "tareas_total":         tareas_total,
        "tareas_completadas":   tareas_completadas,
        "tareas_retrasadas":    tareas_retrasadas,
        "incidencias_abiertas": incidencias_abiertas,
        "avance_esperado":      round(avance_esperado, 2),
        "diferencia_avance":    diferencia_avance,
    }


def determinar_nivel_riesgo(probabilidad: float) -> str:
    if probabilidad >= 0.65:
        return "alto"
    elif probabilidad >= 0.35:
        return "medio"
    else:
        return "bajo"


def predecir_retraso(proyecto: Proyecto, db: Session) -> dict:
    modelo, scaler, features = cargar_modelo()
    features_dict = extraer_features(proyecto, db)
    X = np.array([[features_dict[f] for f in features]])
    X_scaled = scaler.transform(X)
    probabilidad = float(modelo.predict_proba(X_scaled)[0][1])
    nivel_riesgo = determinar_nivel_riesgo(probabilidad)

    return {
        "proyecto_id":     proyecto.id,
        "proyecto_titulo": proyecto.titulo,
        "prob_retraso":    round(probabilidad, 4),
        "porcentaje":      round(probabilidad * 100, 2),
        "nivel_riesgo":    nivel_riesgo,
        "features":        features_dict,
        "interpretacion":  _generar_interpretacion(features_dict, nivel_riesgo),
        "recomendaciones": _generar_recomendaciones(features_dict, nivel_riesgo),
    }


def _generar_interpretacion(features: dict, nivel: str) -> str:
    diferencia  = features["diferencia_avance"]
    retrasadas  = features["tareas_retrasadas"]
    incidencias = features["incidencias_abiertas"]
    partes = []

    if diferencia < -15:
        partes.append(
            f"el avance real ({features['avance_pct']}%) esta muy por debajo "
            f"del esperado ({features['avance_esperado']}%)"
        )
    elif diferencia < -5:
        partes.append("el avance esta ligeramente por debajo del planificado")

    if retrasadas > 3:
        partes.append(f"hay {retrasadas} tareas fuera de fecha")
    elif retrasadas > 0:
        partes.append(f"hay {retrasadas} tarea(s) con retraso")

    if incidencias > 5:
        partes.append(f"existen {incidencias} incidencias abiertas sin resolver")
    elif incidencias > 0:
        partes.append(f"hay {incidencias} incidencia(s) pendiente(s)")

    if not partes:
        return "El proyecto muestra indicadores dentro de los rangos normales."

    return "Factores de riesgo detectados: " + ", ".join(partes) + "."


def _generar_recomendaciones(features: dict, nivel: str) -> list:
    recomendaciones = []

    if nivel == "alto":
        recomendaciones.append("URGENTE: Convocar reunion de emergencia con el equipo")

    if features["diferencia_avance"] < -10:
        recomendaciones.append("Revisar y redistribuir la carga de trabajo del equipo")

    if features["tareas_retrasadas"] > 2:
        recomendaciones.append("Priorizar las tareas retrasadas y reasignar recursos")

    if features["incidencias_abiertas"] > 3:
        recomendaciones.append("Resolver las incidencias criticas antes de continuar")

    if features["tareas_total"] == 0:
        recomendaciones.append("Definir y registrar las tareas del proyecto")

    if not recomendaciones:
        recomendaciones.append("Mantener el ritmo actual y monitorear semanalmente")

    return recomendaciones

