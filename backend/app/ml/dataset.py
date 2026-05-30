import pandas as pd
import numpy as np

def generar_dataset(n_muestras: int = 500, semilla: int = 42) -> pd.DataFrame:
    """
    Genera un dataset simulado de proyectos de software.
    En produccion este dataset vendria de la base de datos real.
    
    Columnas:
    - avance_pct: porcentaje de avance real (0-100)
    - dias_transcurridos: dias desde inicio del proyecto
    - dias_totales: duracion total planificada en dias
    - tareas_total: numero total de tareas
    - tareas_completadas: tareas terminadas
    - tareas_retrasadas: tareas fuera de fecha limite
    - incidencias_abiertas: incidencias sin resolver
    - avance_esperado: avance que deberia tener segun tiempo
    - diferencia_avance: avance_real - avance_esperado
    - retraso: 1=proyecto se retraso, 0=proyecto a tiempo (TARGET)
    """
    np.random.seed(semilla)

    # Generar caracteristicas base
    dias_totales        = np.random.randint(30, 365, n_muestras)
    progreso_tiempo     = np.random.uniform(0.1, 1.0, n_muestras)
    dias_transcurridos  = (dias_totales * progreso_tiempo).astype(int)
    avance_esperado     = progreso_tiempo * 100

    # Proyectos con retraso tienden a tener menor avance del esperado
    retraso = np.random.binomial(1, 0.4, n_muestras)

    # Avance real: proyectos retrasados tienen menos avance
    avance_pct = np.where(
        retraso == 1,
        np.clip(avance_esperado - np.random.uniform(10, 40, n_muestras), 0, 100),
        np.clip(avance_esperado + np.random.uniform(-5, 15, n_muestras), 0, 100),
    ).astype(int)

    tareas_total       = np.random.randint(5, 50, n_muestras)
    tareas_completadas = np.where(
        retraso == 1,
        (tareas_total * avance_pct / 100 * np.random.uniform(0.5, 0.85, n_muestras)).astype(int),
        (tareas_total * avance_pct / 100 * np.random.uniform(0.85, 1.0, n_muestras)).astype(int),
    )
    tareas_completadas = np.clip(tareas_completadas, 0, tareas_total)

    tareas_retrasadas = np.where(
        retraso == 1,
        np.random.randint(2, 10, n_muestras),
        np.random.randint(0, 3,  n_muestras),
    )

    incidencias_abiertas = np.where(
        retraso == 1,
        np.random.randint(2, 15, n_muestras),
        np.random.randint(0, 4,  n_muestras),
    )

    diferencia_avance = avance_pct - avance_esperado

    df = pd.DataFrame({
        'avance_pct':          avance_pct,
        'dias_transcurridos':  dias_transcurridos,
        'dias_totales':        dias_totales,
        'tareas_total':        tareas_total,
        'tareas_completadas':  tareas_completadas,
        'tareas_retrasadas':   tareas_retrasadas,
        'incidencias_abiertas':incidencias_abiertas,
        'avance_esperado':     avance_esperado.round(2),
        'diferencia_avance':   diferencia_avance.round(2),
        'retraso':             retraso,
    })

    return df


if __name__ == "__main__":
    df = generar_dataset(500)
    print("Dataset generado:")
    print(df.head(10))
    print(f"\nForma: {df.shape}")
    print(f"\nDistribucion target:")
    print(df['retraso'].value_counts())
    print(f"\nEstadisticas:")
    print(df.describe())
    df.to_csv("app/ml/dataset_proyectos.csv", index=False)
    print("\nDataset guardado en app/ml/dataset_proyectos.csv")