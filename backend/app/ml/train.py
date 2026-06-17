import pandas as pd
import numpy as np
import joblib
import os
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, confusion_matrix,
    classification_report,
)
try:
    from app.ml.dataset import generar_dataset
except ImportError:
    from dataset import generar_dataset

# ─────────────────────────────────────────────────────────────
# CONFIGURACION
# ─────────────────────────────────────────────────────────────
RUTA_MODELO    = "modelo_rl.pkl"
RUTA_SCALER    = "scaler_rl.pkl"
RUTA_FEATURES  = "features_rl.pkl"
SEMILLA        = 42

FEATURES = [
    'avance_pct',
    'dias_transcurridos',
    'dias_totales',
    'tareas_total',
    'tareas_completadas',
    'tareas_retrasadas',
    'incidencias_abiertas',
    'avance_esperado',
    'diferencia_avance',
]
TARGET = 'retraso'


def entrenar():
    print("=" * 60)
    print("ENTRENAMIENTO DEL MODELO DE REGRESION LOGISTICA")
    print("Sistema Applicatics - Prediccion de Retraso")
    print("=" * 60)

    # ── 1. Cargar dataset ──────────────────────────────────────
    print("\n[1/6] Generando dataset de entrenamiento...")
    df = generar_dataset(n_muestras=500, semilla=SEMILLA)
    print(f"      Muestras totales: {len(df)}")
    print(f"      Proyectos con retraso:  {df[TARGET].sum()} ({df[TARGET].mean()*100:.1f}%)")
    print(f"      Proyectos sin retraso:  {(df[TARGET]==0).sum()} ({(df[TARGET]==0).mean()*100:.1f}%)")

    # ── 2. Separar features y target ───────────────────────────
    print("\n[2/6] Separando features y target...")
    X = df[FEATURES]
    y = df[TARGET]
    print(f"      Features: {FEATURES}")

    # ── 3. Dividir en entrenamiento y prueba ───────────────────
    print("\n[3/6] Dividiendo datos (80% entrenamiento / 20% prueba)...")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=SEMILLA, stratify=y
    )
    print(f"      Entrenamiento: {len(X_train)} muestras")
    print(f"      Prueba:        {len(X_test)} muestras")

    # ── 4. Escalar features ────────────────────────────────────
    print("\n[4/6] Escalando features con StandardScaler...")
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled  = scaler.transform(X_test)

    # ── 5. Entrenar modelo ─────────────────────────────────────
    print("\n[5/6] Entrenando modelo de Regresion Logistica...")
    modelo = LogisticRegression(
        C=1.0,
        max_iter=1000,
        random_state=SEMILLA,
        solver='lbfgs',
    )
    modelo.fit(X_train_scaled, y_train)
    print("      Modelo entrenado exitosamente")

    # ── 6. Evaluar modelo ──────────────────────────────────────
    print("\n[6/6] Evaluando el modelo...")
    y_pred      = modelo.predict(X_test_scaled)
    y_pred_prob = modelo.predict_proba(X_test_scaled)[:, 1]

    accuracy  = accuracy_score(y_test, y_pred)
    precision = precision_score(y_test, y_pred)
    recall    = recall_score(y_test, y_pred)
    f1        = f1_score(y_test, y_pred)
    roc_auc   = roc_auc_score(y_test, y_pred_prob)
    cm        = confusion_matrix(y_test, y_pred)

    print("\n" + "─" * 40)
    print("METRICAS DEL MODELO:")
    print("─" * 40)
    print(f"  Accuracy  (exactitud):  {accuracy:.4f}  ({accuracy*100:.2f}%)")
    print(f"  Precision:              {precision:.4f}  ({precision*100:.2f}%)")
    print(f"  Recall    (sensib.):    {recall:.4f}  ({recall*100:.2f}%)")
    print(f"  F1-Score:               {f1:.4f}  ({f1*100:.2f}%)")
    print(f"  ROC-AUC:                {roc_auc:.4f}  ({roc_auc*100:.2f}%)")
    print("─" * 40)
    print(f"\nMatriz de confusion:")
    print(f"  VP={cm[1,1]}  FN={cm[1,0]}")
    print(f"  FP={cm[0,1]}  VN={cm[0,0]}")
    print("\nReporte completo:")
    print(classification_report(y_test, y_pred,
          target_names=['Sin retraso', 'Con retraso']))

    # Coeficientes del modelo (interpretabilidad)
    print("\nCoeficientes del modelo (impacto de cada variable):")
    coefs = pd.DataFrame({
        'feature':     FEATURES,
        'coeficiente': modelo.coef_[0],
    }).sort_values('coeficiente', ascending=False)
    print(coefs.to_string(index=False))

    # ── Guardar modelo, scaler y features ─────────────────────
    joblib.dump(modelo,   RUTA_MODELO)
    joblib.dump(scaler,   RUTA_SCALER)
    joblib.dump(FEATURES, RUTA_FEATURES)

    print(f"\n✔ Modelo guardado en:  {RUTA_MODELO}")
    print(f"✔ Scaler guardado en:  {RUTA_SCALER}")
    print(f"✔ Features guardado en:{RUTA_FEATURES}")
    print("\n" + "=" * 60)
    print("ENTRENAMIENTO COMPLETADO EXITOSAMENTE")
    print("=" * 60)

    return {
        "accuracy":  round(accuracy,  4),
        "precision": round(precision, 4),
        "recall":    round(recall,    4),
        "f1":        round(f1,        4),
        "roc_auc":   round(roc_auc,   4),
    }


if __name__ == "__main__":
    entrenar()