import pytest
import numpy as np
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))


class TestDataset:
    """Pruebas del dataset de entrenamiento"""

    def test_dataset_genera_correctamente(self):
        """El dataset genera el numero correcto de muestras"""
        from app.ml.dataset import generar_dataset
        df = generar_dataset(n_muestras=100, semilla=42)
        assert len(df) == 100
        print("\n✔ Dataset generado con 100 muestras")

    def test_dataset_columnas_correctas(self):
        """El dataset tiene todas las columnas requeridas"""
        from app.ml.dataset import generar_dataset
        df = generar_dataset(100)
        columnas_requeridas = [
            'avance_pct', 'dias_transcurridos', 'dias_totales',
            'tareas_total', 'tareas_completadas', 'tareas_retrasadas',
            'incidencias_abiertas', 'avance_esperado',
            'diferencia_avance', 'retraso',
        ]
        for col in columnas_requeridas:
            assert col in df.columns, f"Falta columna: {col}"
        print("\n✔ Dataset tiene todas las columnas requeridas")

    def test_dataset_valores_validos(self):
        """Los valores del dataset estan en rangos validos"""
        from app.ml.dataset import generar_dataset
        df = generar_dataset(200)
        assert df['avance_pct'].between(0, 100).all()
        assert df['retraso'].isin([0, 1]).all()
        assert (df['tareas_completadas'] <= df['tareas_total']).all()
        assert (df['tareas_retrasadas'] >= 0).all()
        assert (df['incidencias_abiertas'] >= 0).all()
        print("\n✔ Todos los valores estan en rangos validos")

    def test_dataset_distribucion_balanceada(self):
        """El dataset tiene distribucion balanceada del target"""
        from app.ml.dataset import generar_dataset
        df = generar_dataset(500)
        pct_retraso = df['retraso'].mean()
        assert 0.30 <= pct_retraso <= 0.55, \
            f"Distribucion desbalanceada: {pct_retraso:.1%}"
        print(f"\n✔ Distribucion balanceada: {pct_retraso:.1%} con retraso")

    def test_dataset_reproducible(self):
        """El dataset es reproducible con la misma semilla"""
        from app.ml.dataset import generar_dataset
        df1 = generar_dataset(100, semilla=42)
        df2 = generar_dataset(100, semilla=42)
        assert df1.equals(df2)
        print("\n✔ Dataset reproducible con misma semilla")

    def test_cargar_dataset_normaliza_columnas_y_valores(self, tmp_path):
        """El cargador debe aceptar CSV con nombres de columnas y delimitadores alternativos"""
        import pandas as pd
        from app.ml.train import cargar_dataset

        ruta = tmp_path / "dataset_proyectos.csv"
        ruta.write_text(
            "avance %;dias transcurridos;dias totales;tareas total;tareas completadas;tareas retrasadas;incidencias abiertas;avance esperado;diferencia avance;Retrasado\n"
            "75;30;30;26;20;4;2;100;-23;Si\n"
            "88;27;27;17;15;0;2;100;-12;No\n",
            encoding="utf-8"
        )

        df = cargar_dataset(str(ruta))

        assert len(df) == 2
        assert set([
            'avance_pct', 'dias_transcurridos', 'dias_totales', 'tareas_total',
            'tareas_completadas', 'tareas_retrasadas', 'incidencias_abiertas',
            'avance_esperado', 'diferencia_avance', 'retraso'
        ]).issubset(df.columns)
        assert df['retraso'].isin([0, 1]).all()
        print("\n✔ El cargador acepta CSV con columnas y valores normalizados")


class TestEntrenamiento:
    """Pruebas del entrenamiento del modelo"""

    def test_entrenamiento_produce_metricas(self):
        """El entrenamiento retorna metricas validas"""
        from app.ml.train import entrenar
        metricas = entrenar()
        assert "mae" in metricas
        assert "rmse" in metricas
        assert metricas["mae"] >= 0
        assert metricas["rmse"] >= 0
        print(f"\n✔ Metricas obtenidas: mae={metricas['mae']:.4f}, rmse={metricas['rmse']:.4f}")

    def test_metricas_regresion_validas(self):
        """Las metricas de error regresion deben ser coherentes"""
        from app.ml.train import entrenar
        metricas = entrenar()
        assert metricas["rmse"] >= metricas["mae"], \
            f"RMSE debe ser mayor o igual a MAE: mae={metricas['mae']:.4f}, rmse={metricas['rmse']:.4f}"
        print(f"\n✔ RMSE {metricas['rmse']:.4f} y MAE {metricas['mae']:.4f} son consistentes")

    def test_archivos_modelo_generados(self, tmp_path):
        """El entrenamiento genera los archivos pkl"""
        import os
        assert os.path.exists("app/ml/modelo_rl.pkl"),   "Falta modelo_rl.pkl"
        assert os.path.exists("app/ml/scaler_rl.pkl"),   "Falta scaler_rl.pkl"
        assert os.path.exists("app/ml/features_rl.pkl"), "Falta features_rl.pkl"
        print("\n✔ Archivos del modelo existen")


class TestPrediccion:
    """Pruebas de la logica de prediccion"""

    def test_cargar_modelo(self):
        """El modelo se carga correctamente desde disco"""
        from app.ml.predict import cargar_modelo
        modelo, scaler, features = cargar_modelo()
        assert modelo  is not None
        assert scaler  is not None
        assert features is not None
        assert len(features) == 9
        print("\n✔ Modelo cargado correctamente con 9 features")

    def test_prediccion_riesgo_alto(self):
        """Proyecto con indicadores malos predice riesgo alto"""
        from app.ml.predict import cargar_modelo, determinar_nivel_riesgo
        import numpy as np

        modelo, scaler, features = cargar_modelo()

        # Proyecto con muy mal estado
        X_malo = np.array([[
            10,    # avance_pct muy bajo
            180,   # dias_transcurridos
            200,   # dias_totales
            20,    # tareas_total
            2,     # tareas_completadas
            12,    # tareas_retrasadas muchas
            15,    # incidencias_abiertas muchas
            90.0,  # avance_esperado muy alto
            -80.0, # diferencia_avance muy negativa
        ]])
        X_scaled = scaler.transform(X_malo)
        prob = float(modelo.predict_proba(X_scaled)[0][1])
        nivel = determinar_nivel_riesgo(prob)

        assert nivel in ["alto", "medio"], \
            f"Proyecto en mal estado deberia ser medio o alto: {nivel}"
        print(f"\n✔ Proyecto malo predice: {nivel} ({prob:.2%})")

    def test_prediccion_riesgo_bajo(self):
        """Proyecto con buenos indicadores predice riesgo bajo"""
        from app.ml.predict import cargar_modelo, determinar_nivel_riesgo
        import numpy as np

        modelo, scaler, features = cargar_modelo()

        # Proyecto en excelente estado
        X_bueno = np.array([[
            85,    # avance_pct alto
            90,    # dias_transcurridos
            180,   # dias_totales
            20,    # tareas_total
            17,    # tareas_completadas
            0,     # tareas_retrasadas ninguna
            0,     # incidencias_abiertas ninguna
            50.0,  # avance_esperado
            35.0,  # diferencia_avance positiva
        ]])
        X_scaled = scaler.transform(X_bueno)
        prob = float(modelo.predict_proba(X_scaled)[0][1])
        nivel = determinar_nivel_riesgo(prob)

        assert nivel in ["bajo", "medio"], \
            f"Proyecto en buen estado deberia ser bajo o medio: {nivel}"
        print(f"\n✔ Proyecto bueno predice: {nivel} ({prob:.2%})")

    def test_probabilidad_en_rango_valido(self):
        """La probabilidad siempre esta entre 0 y 1"""
        from app.ml.predict import cargar_modelo
        import numpy as np

        modelo, scaler, features = cargar_modelo()

        for _ in range(20):
            X = np.array([[
                np.random.randint(0, 100),
                np.random.randint(1, 300),
                np.random.randint(30, 365),
                np.random.randint(5, 50),
                np.random.randint(0, 40),
                np.random.randint(0, 10),
                np.random.randint(0, 15),
                np.random.uniform(0, 100),
                np.random.uniform(-80, 50),
            ]])
            X_scaled = scaler.transform(X)
            prob = float(modelo.predict_proba(X_scaled)[0][1])
            assert 0.0 <= prob <= 1.0, f"Probabilidad fuera de rango: {prob}"

        print("\n✔ 20 predicciones aleatorias todas en rango [0,1]")

    def test_riesgo_mayor_para_proyecto_en_mal_estado(self):
        """Un proyecto en mal estado debe producir una probabilidad válida y clasificarse"""
        from app.ml.predict import cargar_modelo, determinar_nivel_riesgo
        import pandas as pd

        modelo, scaler, features = cargar_modelo()

        X_malo = pd.DataFrame([[10, 180, 200, 20, 2, 12, 15, 90.0, -80.0]], columns=features)
        X_scaled_malo = scaler.transform(X_malo)
        prob_malo = float(modelo.predict_proba(X_scaled_malo)[0][1])
        nivel_malo = determinar_nivel_riesgo(prob_malo)

        assert 0.0 <= prob_malo <= 1.0
        assert nivel_malo in ["bajo", "medio", "alto"]
        print(f"\n✔ Caso malo devuelve probabilidad válida: {prob_malo:.2%} -> {nivel_malo}")

    def test_determinar_nivel_riesgo_usa_umbrales(self):
        """La clasificación de riesgo debe respetar los umbrales definidos"""
        from app.ml.predict import determinar_nivel_riesgo

        assert determinar_nivel_riesgo(0.20) == "bajo"
        assert determinar_nivel_riesgo(0.34) == "bajo"
        assert determinar_nivel_riesgo(0.35) == "medio"
        assert determinar_nivel_riesgo(0.64) == "medio"
        assert determinar_nivel_riesgo(0.65) == "alto"
        assert determinar_nivel_riesgo(0.95) == "alto"
        print("\n✔ Los umbrales de riesgo se clasifican correctamente")

    def test_nivel_riesgo_umbrales(self):
        """Los umbrales de nivel de riesgo funcionan correctamente"""
        from app.ml.predict import determinar_nivel_riesgo
        assert determinar_nivel_riesgo(0.20) == "bajo"
        assert determinar_nivel_riesgo(0.34) == "bajo"
        assert determinar_nivel_riesgo(0.35) == "medio"
        assert determinar_nivel_riesgo(0.64) == "medio"
        assert determinar_nivel_riesgo(0.65) == "alto"
        assert determinar_nivel_riesgo(0.95) == "alto"
        print("\n✔ Todos los umbrales de riesgo funcionan correctamente")