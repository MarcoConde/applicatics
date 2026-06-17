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


class TestEntrenamiento:
    """Pruebas del entrenamiento del modelo"""

    def test_entrenamiento_produce_metricas(self):
        """El entrenamiento retorna metricas validas"""
        from app.ml.train import entrenar
        metricas = entrenar()
        assert "accuracy"  in metricas
        assert "precision" in metricas
        assert "recall"    in metricas
        assert "f1"        in metricas
        assert "roc_auc"   in metricas
        print(f"\n✔ Metricas obtenidas: accuracy={metricas['accuracy']:.4f}")

    def test_accuracy_minima_aceptable(self):
        """El modelo debe superar el 75% de accuracy"""
        from app.ml.train import entrenar
        metricas = entrenar()
        assert metricas["accuracy"] >= 0.75, \
            f"Accuracy insuficiente: {metricas['accuracy']:.2%}"
        print(f"\n✔ Accuracy {metricas['accuracy']:.2%} supera el minimo")

    def test_roc_auc_minimo(self):
        """El ROC-AUC debe superar 0.80"""
        from app.ml.train import entrenar
        metricas = entrenar()
        assert metricas["roc_auc"] >= 0.80, \
            f"ROC-AUC insuficiente: {metricas['roc_auc']:.4f}"
        print(f"\n✔ ROC-AUC {metricas['roc_auc']:.4f} supera el minimo")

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