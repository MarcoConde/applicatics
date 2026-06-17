import pytest
from tests.conftest import auth_headers


class TestTareas:
    """Pruebas CRUD de tareas"""

    def crear_proyecto_base(self, client, token):
        """Helper para crear un proyecto de prueba"""
        res = client.post("/proyectos", json={
            "titulo":         "Proyecto para Tareas",
            "fecha_inicio":   "2024-01-01",
            "fecha_fin_plan": "2024-12-31",
            "estado":         "en_progreso",
        }, headers=auth_headers(token))
        return res.json()["id"]

    def test_crear_tarea(self, client, token_jefe, jefe_user):
        """Jefe puede crear una tarea en un proyecto"""
        proyecto_id = self.crear_proyecto_base(client, token_jefe)

        res = client.post("/tareas", json={
            "titulo":       "Disenar base de datos",
            "descripcion":  "Crear el modelo entidad-relacion",
            "proyecto_id":  proyecto_id,
            "estado":       "pendiente",
            "prioridad":    "alta",
            "avance_pct":   0,
            "fecha_limite": "2024-03-31",
        }, headers=auth_headers(token_jefe))

        assert res.status_code == 201
        data = res.json()
        assert data["titulo"] == "Disenar base de datos"
        assert data["avance_pct"] == 0
        print(f"\n✔ Tarea creada: ID {data['id']}")

    def test_actualizar_avance_tarea(self, client, token_jefe, jefe_user):
        """Actualizar el porcentaje de avance de una tarea"""
        proyecto_id = self.crear_proyecto_base(client, token_jefe)

        crear_res = client.post("/tareas", json={
            "titulo":      "Implementar login",
            "proyecto_id": proyecto_id,
            "avance_pct":  0,
            "estado":      "pendiente",
            "prioridad":   "alta",
        }, headers=auth_headers(token_jefe))
        tarea_id = crear_res.json()["id"]

        res = client.put(f"/tareas/{tarea_id}", json={
            "avance_pct": 75,
            "estado":     "en_progreso",
        }, headers=auth_headers(token_jefe))

        assert res.status_code == 200
        assert res.json()["avance_pct"] == 75
        assert res.json()["estado"] == "en_progreso"
        print("\n✔ Avance actualizado a 75%")

    def test_avance_fuera_de_rango(self, client, token_jefe, jefe_user):
        """Avance mayor a 100 es rechazado"""
        proyecto_id = self.crear_proyecto_base(client, token_jefe)

        res = client.post("/tareas", json={
            "titulo":      "Tarea invalida",
            "proyecto_id": proyecto_id,
            "avance_pct":  150,
            "estado":      "pendiente",
            "prioridad":   "media",
        }, headers=auth_headers(token_jefe))

        assert res.status_code == 422
        print("\n✔ Avance > 100 rechazado por validacion")

    def test_listar_tareas_por_proyecto(self, client, token_jefe, jefe_user):
        """Listar tareas filtrando por proyecto"""
        proyecto_id = self.crear_proyecto_base(client, token_jefe)

        for titulo in ["Tarea 1", "Tarea 2", "Tarea 3"]:
            client.post("/tareas", json={
                "titulo":      titulo,
                "proyecto_id": proyecto_id,
                "avance_pct":  0,
                "estado":      "pendiente",
                "prioridad":   "media",
            }, headers=auth_headers(token_jefe))

        res = client.get(
            f"/tareas/proyecto/{proyecto_id}",
            headers=auth_headers(token_jefe),
        )
        assert res.status_code == 200
        assert len(res.json()) == 3
        print(f"\n✔ 3 tareas listadas para el proyecto {proyecto_id}")

    def test_eliminar_tarea(self, client, token_jefe, jefe_user):
        """Jefe puede eliminar una tarea"""
        proyecto_id = self.crear_proyecto_base(client, token_jefe)

        crear_res = client.post("/tareas", json={
            "titulo":      "Tarea a eliminar",
            "proyecto_id": proyecto_id,
            "avance_pct":  0,
            "estado":      "pendiente",
            "prioridad":   "baja",
        }, headers=auth_headers(token_jefe))
        tarea_id = crear_res.json()["id"]

        res = client.delete(
            f"/tareas/{tarea_id}",
            headers=auth_headers(token_jefe),
        )
        assert res.status_code == 200
        print("\n✔ Tarea eliminada correctamente")