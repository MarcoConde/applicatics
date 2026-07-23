import os
import re
import sys
import joblib
import pandas as pd
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error
from app.ml.dataset import generar_dataset

DIRECTORIO_ML = os.path.dirname(os.path.abspath(__file__))
RUTA_MODELO   = os.path.join(DIRECTORIO_ML, "modelo_rl.pkl")
RUTA_SCALER   = os.path.join(DIRECTORIO_ML, "scaler_rl.pkl")
RUTA_FEATURES = os.path.join(DIRECTORIO_ML, "features_rl.pkl")
RUTA_CSV      = os.path.join(DIRECTORIO_ML, "dataset_real.csv")

FEATURES = [
    "avance_pct",
    "dias_transcurridos",
    "dias_totales",
    "tareas_total",
    "tareas_completadas",
    "tareas_retrasadas",
    "incidencias_abiertas",
    "avance_esperado",
    "diferencia_avance",
]

ALIASES_COLUMNAS = {
    "avance_pct": ["avance_pct", "avance", "avance_porcentaje", "avance_porciento"],
    "dias_transcurridos": ["dias_transcurridos", "dias_transcurrido", "dias_en_proyecto"],
    "dias_totales": ["dias_totales", "dias_total", "duracion_total", "duracion_dias"],
    "tareas_total": ["tareas_total", "tareas_totales", "total_tareas"],
    "tareas_completadas": ["tareas_completadas", "tareas_completada", "tareas_terminadas", "tareas_realizadas"],
    "tareas_retrasadas": ["tareas_retrasadas", "tareas_retrasada", "tareas_fuera_de_fecha", "retrasadas"],
    "incidencias_abiertas": ["incidencias_abiertas", "incidencias_abierta", "incidencias_pendientes", "incidencias"],
    "avance_esperado": ["avance_esperado", "avance_esperado_pct", "avance_planeado"],
    "diferencia_avance": ["diferencia_avance", "diferencia", "diferencia_avance_real"],
    "retraso": ["retraso", "retrasado", "atraso", "delay", "delayed", "target"],
}


def _normalizar_nombre_columna(columna):
    texto = str(columna).strip().lower()
    texto = texto.translate(str.maketrans({"á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u", "ñ": "n"}))
    texto = re.sub(r"[^a-z0-9]+", "_", texto)
    return re.sub(r"_+", "_", texto).strip("_")


def _normalizar_valor_retraso(valor):
    if pd.isna(valor):
        return np.nan
    if isinstance(valor, (bool, np.bool_)):
        return int(valor)
    if isinstance(valor, (int, float, np.integer, np.floating)):
        return int(float(valor)) if float(valor) in {0.0, 1.0} else int(float(valor))
    texto = str(valor).strip().lower()
    texto = texto.translate(str.maketrans({"á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u", "ñ": "n"}))
    if texto in {"1", "si", "s", "yes", "true", "y", "retrasado", "atrasado", "delay", "delayed", "t"}:
        return 1
    if texto in {"0", "no", "n", "false", "f", "a_tiempo", "a tiempo", "sin_retraso", "sin retraso", "normal"}:
        return 0
    return np.nan


def _normalizar_dataset(df):
    columnas_originales = list(df.columns)
    columnas_renombradas = {}

    for col in columnas_originales:
        nombre_normalizado = _normalizar_nombre_columna(col)
        canonical = None
        for target, aliases in ALIASES_COLUMNAS.items():
            if nombre_normalizado in aliases:
                canonical = target
                break
        if canonical:
            columnas_renombradas[col] = canonical
        else:
            columnas_renombradas[col] = nombre_normalizado

    df = df.rename(columns=columnas_renombradas)

    for feature in FEATURES:
        if feature in df.columns:
            df[feature] = pd.to_numeric(df[feature], errors="coerce")
            df[feature] = df[feature].fillna(0)
            if feature == "avance_pct" or feature == "avance_esperado":
                df[feature] = df[feature].clip(0, 100)
            if feature in {"dias_transcurridos", "dias_totales", "tareas_total", "tareas_completadas", "tareas_retrasadas", "incidencias_abiertas"}:
                df[feature] = df[feature].fillna(0).astype(int)
            else:
                df[feature] = df[feature].astype(float)

    if "retraso" in df.columns:
        df["retraso"] = df["retraso"].apply(_normalizar_valor_retraso)
        df["retraso"] = pd.to_numeric(df["retraso"], errors="coerce")
        df["retraso"] = df["retraso"].fillna(0)
        df["retraso"] = df["retraso"].clip(0, 1).astype(int)

    df = df.dropna(subset=FEATURES + ["retraso"])
    return df


def cargar_dataset(ruta_csv=None):
    ruta = ruta_csv or RUTA_CSV
    if os.path.exists(ruta):
        df = pd.read_csv(ruta, sep=None, engine="python")
    else:
        print("[AVISO] No se encontro el CSV real. Usando dataset sintético generado localmente.")
        df = generar_dataset(n_muestras=500, semilla=42)

    df = _normalizar_dataset(df)

    columnas_faltantes = [c for c in FEATURES + ["retraso"]
                          if c not in df.columns]
    if columnas_faltantes:
        raise ValueError(
            "El dataset no tiene las columnas requeridas: " +
            str(columnas_faltantes)
        )
    if len(df) < 2:
        raise ValueError("El dataset debe tener al menos 2 filas válidas para entrenar")
    return df


def entrenar(ruta_csv=None):
    print("")
    print("=" * 60)
    print("ENTRENAMIENTO DEL MODELO DE REGRESION LOGISTICA")
    print("Sistema Applicatics - La Paz, Bolivia")
    print("=" * 60)

    df = cargar_dataset(ruta_csv)
    n  = len(df)
    print("[1/5] Dataset cargado:")
    print("      Muestras totales: " + str(n))
    print("      Con retraso : " + str(int(df["retraso"].sum())) +
          " (" + str(round(df["retraso"].mean() * 100, 1)) + "%)")
    print("      Sin retraso : " + str(int((df["retraso"] == 0).sum())) +
          " (" + str(round((1 - df["retraso"].mean()) * 100, 1)) + "%)")

    print("[2/5] Separando features y target...")
    X = df[FEATURES]
    y = df["retraso"]

    print("[3/5] Dividiendo datos...")
    if n < 10:
        X_train, X_test = X, X
        y_train, y_test = y, y
        print("      Pocos datos: entrenando con todas las muestras.")
    else:
        test_size = 0.2 if n >= 20 else 0.1
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=test_size, random_state=42
        )
        print("      Entrenamiento: " + str(len(X_train)) + " muestras")
        print("      Prueba       : " + str(len(X_test))  + " muestras")

    print("[4/5] Entrenando modelo de Regresion Logistica...")
    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s  = scaler.transform(X_test)

    modelo = LogisticRegression(
        max_iter=1000,
        random_state=42,
        class_weight="balanced"
    )
    modelo.fit(X_train_s, y_train)
    print("      Modelo entrenado exitosamente")

    print("[5/5] Evaluando el modelo...")
    y_pred = modelo.predict(X_test_s)

    mae = round(float(mean_absolute_error(y_test, y_pred)), 4)
    rmse = round(float(mean_squared_error(y_test, y_pred, squared=False)), 4)

    metricas = {
        "mae":       mae,
        "rmse":      rmse,
        "n_muestras": n,
    }

    print("")
    print("METRICAS DEL MODELO:")
    print("  MAE  : " + str(metricas["mae"]))
    print("  RMSE : " + str(metricas["rmse"]))
    print("  Muestras  : " + str(n))

    print("")
    print("Coeficientes del modelo:")
    coefs = sorted(
        zip(FEATURES, modelo.coef_[0]),
        key=lambda x: abs(x[1]),
        reverse=True
    )
    for feat, coef in coefs:
        print("  " + feat.ljust(25) + str(round(coef, 6)))

    joblib.dump(modelo, RUTA_MODELO)
    joblib.dump(scaler, RUTA_SCALER)
    joblib.dump(FEATURES, RUTA_FEATURES)

    print("")
    print("Modelo guardado  : " + RUTA_MODELO)
    print("Scaler guardado  : " + RUTA_SCALER)
    print("Features guardado: " + RUTA_FEATURES)
    print("=" * 60)
    print("ENTRENAMIENTO COMPLETADO EXITOSAMENTE")
    print("=" * 60)

    return metricas


if __name__ == "__main__":
    ruta = sys.argv[1] if len(sys.argv) > 1 else None
    entrenar(ruta)