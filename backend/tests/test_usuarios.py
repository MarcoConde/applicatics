import pytest
from tests.conftest import auth_headers


class TestGestionUsuarios:
    """Pruebas de la gestion de usuarios"""

    def test_listar_usuarios_como_admin(self, client, token_admin, admin_user):
        """Admin puede listar todos los usuarios"""
        res = client.get(
            "/usuarios",
            headers=auth_headers(token_admin)
        )
        assert res.status_code == 200
        assert isinstance(res.json(), list)
        assert len(res.json()) >= 1
        print(f"\n✔ Admin lista {len(res.json())} usuario(s)")

    def test_listar_usuarios_como_desarrollador(
        self, client, token_dev, dev_user
    ):
        """Desarrollador NO puede listar usuarios (403)"""
        res = client.get(
            "/usuarios",
            headers=auth_headers(token_dev)
        )
        assert res.status_code == 403
        print("\n✔ Desarrollador bloqueado de listar usuarios")

    def test_crear_usuario_como_admin(self, client, token_admin, admin_user):
        """Admin puede crear un nuevo usuario"""
        res = client.post(
            "/usuarios",
            json={
                "nombre_completo": "Juan Mamani",
                "email":           "juan@test.com",
                "password":        "Juan1234*",
                "rol":             "desarrollador",
                "telefono":        "72345678",
                "direccion":       "El Alto, La Paz",
                "estado_civil":    "soltero",
                "genero":          "masculino",
            },
            headers=auth_headers(token_admin),
        )
        assert res.status_code == 201
        data = res.json()
        assert data["email"] == "juan@test.com"
        assert data["rol"] == "desarrollador"
        assert data["primer_login"] == True
        print(f"\n✔ Usuario creado: {data['email']}")

    def test_crear_usuario_email_duplicado(
        self, client, token_admin, admin_user
    ):
        """No se puede crear usuario con email ya registrado"""
        client.post("/usuarios", json={
            "nombre_completo": "Admin Duplicado",
            "email":           "admin@test.com",
            "password":        "Admin1234*",
            "rol":             "admin",
        }, headers=auth_headers(token_admin))

        res = client.post("/usuarios", json={
            "nombre_completo": "Admin Duplicado 2",
            "email":           "admin@test.com",
            "password":        "Admin1234*",
            "rol":             "admin",
        }, headers=auth_headers(token_admin))
        assert res.status_code == 400
        print("\n✔ Email duplicado es rechazado")

    def test_obtener_perfil_propio(self, client, token_admin, admin_user):
        """Usuario puede obtener su propio perfil"""
        res = client.get(
            "/usuarios/me",
            headers=auth_headers(token_admin)
        )
        assert res.status_code == 200
        data = res.json()
        assert data["email"] == "admin@test.com"
        assert "password_hash" not in data
        print(f"\n✔ Perfil obtenido: {data['nombre_completo']}")

    def test_actualizar_perfil_propio(self, client, token_admin, admin_user):
        """Usuario puede actualizar su propio perfil"""
        res = client.put(
            "/usuarios/me/perfil",
            json={
                "telefono":  "79123456",
                "direccion": "Miraflores, La Paz",
                "genero":    "masculino",
            },
            headers=auth_headers(token_admin),
        )
        assert res.status_code == 200
        data = res.json()
        assert data["telefono"] == "79123456"
        assert data["direccion"] == "Miraflores, La Paz"
        print("\n✔ Perfil actualizado correctamente")

    def test_rol_invalido_es_rechazado(self, client, token_admin, admin_user):
        """Rol que no existe es rechazado por Pydantic"""
        res = client.post(
            "/usuarios",
            json={
                "nombre_completo": "Test",
                "email":           "test@test.com",
                "password":        "Test1234*",
                "rol":             "rol_inventado",
            },
            headers=auth_headers(token_admin),
        )
        assert res.status_code == 422
        print("\n✔ Rol invalido rechazado por validacion")