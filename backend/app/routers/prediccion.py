from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import json
from app.database import get_db
from app.models.proyecto import Proyecto
from app.models.prediccion import PrediccionRL
from app.ml.predict import predecir_retraso
from app.utils.deps import get_usuario_actual, admin_o_jefe
from app.utils.audit import registrar_log

router = APIRouter(prefix="/prediccion", tags=["Prediccion RL"])


@router.get("/{proyecto_id}")
def predecir(
    proyecto_id: int,
    db: Session = Depends(get_db),
    usuario=Depends(get_usuario_actual),
):
    """
    Ejecuta el modelo RL sobre el proyecto indicado
    y guarda el resultado en la base de datos.
    """
    # Verificar que el proyecto existe
    proyecto = db.query(Proyecto).filter(
        Proyecto.id == proyecto_id
    ).first()
    if not proyecto:
        raise HTTPException(404, "Proyecto no encontrado")

    try:
        # Ejecutar prediccion
        resultado = predecir_retraso(proyecto, db)

        # Guardar en historial
        pred = PrediccionRL(
            proyecto_id=  proyecto_id,
            prob_retraso= resultado["prob_retraso"],
            nivel_riesgo= resultado["nivel_riesgo"],
            features_json=json.dumps(resultado["features"]),
        )
        db.add(pred)
        db.commit()

        registrar_log(
            db, "PREDICCION_RL", usuario.id, "proyectos",
            proyecto_id,
            f"Riesgo: {resultado['nivel_riesgo']} "
            f"({resultado['porcentaje']}%)",
        )

        return resultado

    except FileNotFoundError as e:
        raise HTTPException(
            503,
            "El modelo de prediccion no esta disponible. "
            "Contacte al administrador.",
        )
    except Exception as e:
        raise HTTPException(500, f"Error en la prediccion: {str(e)}")


@router.get("/{proyecto_id}/historial")
def historial_predicciones(
    proyecto_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_usuario_actual),
):
    """Retorna el historial de predicciones de un proyecto"""
    preds = db.query(PrediccionRL).filter(
        PrediccionRL.proyecto_id == proyecto_id
    ).order_by(PrediccionRL.id.desc()).limit(20).all()

    return [
        {
            "id":           p.id,
            "prob_retraso": p.prob_retraso,
            "porcentaje":   round(p.prob_retraso * 100, 2),
            "nivel_riesgo": p.nivel_riesgo,
            "features":     json.loads(p.features_json)
                            if p.features_json else {},
            "calculado_en": p.calculado_en.isoformat()
                            if p.calculado_en else None,
        }
        for p in preds
    ]


@router.post("/reentrenar")
def reentrenar_modelo(
    db: Session = Depends(get_db),
    usuario=Depends(admin_o_jefe),
):
    """
    Reentrena el modelo RL con datos actuales de la BD.
    Solo administradores y jefes de proyecto.
    """
    try:
        from app.ml.train import entrenar
        metricas = entrenar()
        registrar_log(
            db, "REENTRENAR_MODELO", usuario.id,
            detalle=f"Metricas: {metricas}",
        )
        return {
            "mensaje":  "Modelo reentrenado exitosamente",
            "metricas": metricas,
        }
    except Exception as e:
        raise HTTPException(500, f"Error al reentrenar: {str(e)}")