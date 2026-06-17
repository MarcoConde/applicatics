import pytest
from tests.conftest import auth_headers


PROYECTO_BASE = {
    "titulo":         "Sistema de Inventario",
    "descripcion":    "Proyecto de prueba para Applicatics",
    "fecha_inicio":   "2024-01-15",
    "fecha_fin_plan": "2024-06-30",
    "estado":         "en_progreso",
    "presupuesto":    15000.0,
}


class TestProyectos:
    """Pruebas CRUD de proyectos"""

    def test_crear_proyecto_como_jefe(self, client, token_jefe, jefe_user):
        """Jefe puede crear un proyecto"""
        res = client.post(
            "/proyectos",
            json=PROYECTO_BASE,
            headers=auth_headers(token_jefe),
        )
        assert res.status_code == 201
        data = res.json()
        assert data["titulo"] == "Sistema de Inventario"
        assert data["estado"] == "en_progreso"
        print(f"\n✔ Proyecto creado: ID {data['id']}")

    def test_crear_proyecto_como_desarrollador(
        self, client, token_dev, dev_user
    ):
        """Desarrollador NO puede crear proyectos (403)"""
        res = client.post(
            "/proyectos",
            json=PROYECTO_BASE,
            headers=auth_headers(token_dev),
        )
        assert res.status_code == 403
        print("\n✔ Desarrollador bloqueado de crear proyectos")

    def test_listar_proyectos(self, client, token_jefe, jefe_user):
        """Jefe puede listar sus proyectos"""
        client.post(
            "/proyectos",
            json=PROYECTO_BASE,
            headers=auth_headers(token_jefe),
        )
        res = client.get(
            "/proyectos",
            headers=auth_headers(token_jefe)
        )
        assert res.status_code == 200
        proyectos = res.json()
        assert len(proyectos) >= 1
        print(f"\n✔ {len(proyectos)} proyecto(s) listado(s)")

    def test_obtener_proyecto_por_id(self, client, token_jefe, jefe_user):
        """Obtener un proyecto especifico por ID"""
        crear_res = client.post(
            "/proyectos",
            json=PROYECTO_BASE,
            headers=auth_headers(token_jefe),
        )
        proyecto_id = crear_res.json()["id"]

        res = client.get(
            f"/proyectos/{proyecto_id}",
            headers=auth_headers(token_jefe),
        )
        assert res.status_code == 200
        assert res.json()["id"] == proyecto_id
        print(f"\n✔ Proyecto {proyecto_id} obtenido correctamente")

    def test_actualizar_proyecto(self, client, token_jefe, jefe_user):
        """Jefe puede actualizar un proyecto"""
        crear_res = client.post(
            "/proyectos",
            json=PROYECTO_BASE,
            headers=auth_headers(token_jefe),
        )
        proyecto_id = crear_res.json()["id"]

        res = client.put(
            f"/proyectos/{proyecto_id}",
            json={"estado": "completado", "titulo": "Sistema Actualizado"},
            headers=auth_headers(token_jefe),
        )
        assert res.status_code == 200
        assert res.json()["estado"] == "completado"
        assert res.json()["titulo"] == "Sistema Actualizado"
        print("\n✔ Proyecto actualizado correctamente")

    def test_eliminar_proyecto(self, client, token_jefe, jefe_user):
        """Jefe puede eliminar un proyecto"""
        crear_res = client.post(
            "/proyectos",
            json=PROYECTO_BASE,
            headers=auth_headers(token_jefe),
        )
        proyecto_id = crear_res.json()["id"]

        res = client.delete(
            f"/proyectos/{proyecto_id}",
            headers=auth_headers(token_jefe),
        )
        assert res.status_code == 200

        res_get = client.get(
            f"/proyectos/{proyecto_id}",
            headers=auth_headers(token_jefe),
        )
        assert res_get.status_code == 404
        print("\n✔ Proyecto eliminado y verificado como inexistente")

    def test_proyecto_no_encontrado(self, client, token_jefe, jefe_user):
        """Proyecto con ID inexistente retorna 404"""
        res = client.get(
            "/proyectos/99999",
            headers=auth_headers(token_jefe),
        )
        assert res.status_code == 404
        print("\n✔ ID inexistente retorna 404 correctamente")

    def test_estado_invalido_rechazado(self, client, token_jefe, jefe_user):
        """Estado de proyecto invalido es rechazado"""
        datos = {**PROYECTO_BASE, "estado": "estado_inventado"}
        res = client.post(
            "/proyectos",
            json=datos,
            headers=auth_headers(token_jefe),
        )
        assert res.status_code == 422
        print("\n✔ Estado invalido rechazado por Pydantic")

    def test_asignar_desarrollador(
        self, client, token_admin, admin_user, dev_user
    ):
        """Admin puede asignar desarrollador a proyecto"""
        crear_res = client.post(
            "/proyectos",
            json=PROYECTO_BASE,
            headers=auth_headers(token_admin),
        )
        proyecto_id = crear_res.json()["id"]

        res = client.post(
            f"/proyectos/{proyecto_id}/desarrolladores",
            json={"usuario_id": dev_user.id},
            headers=auth_headers(token_admin),
        )
        assert res.status_code == 200
        print(f"\n✔ Desarrollador {dev_user.id} asignado al proyecto")