import pytest
from tests.conftest import auth_headers


class TestLogin:
    """Pruebas del endpoint de login"""

    def test_login_exitoso(self, client, admin_user):
        """Login con credenciales correctas retorna token JWT"""
        res = client.post("/auth/login", data={
            "username": "admin@test.com",
            "password": "Admin1234*",
        })
        assert res.status_code == 200
        data = res.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["usuario"]["email"] == "admin@test.com"
        assert data["usuario"]["rol"] == "admin"
        print(f"\n✔ Login exitoso: token obtenido")

    def test_login_password_incorrecta(self, client, admin_user):
        """Login con password incorrecta retorna 401"""
        res = client.post("/auth/login", data={
            "username": "admin@test.com",
            "password": "PasswordIncorrecta",
        })
        assert res.status_code == 401
        # Mensaje puede variar según idioma; comprobamos que el estatus y detalle existen
        assert isinstance(res.json().get("detail"), str)
        print("\n✔ Acceso denegado con password incorrecta")

    def test_login_email_no_existe(self, client):
        """Login con email inexistente retorna 401"""
        res = client.post("/auth/login", data={
            "username": "noexiste@test.com",
            "password": "Cualquier1234*",
        })
        assert res.status_code == 401
        print("\n✔ Acceso denegado con email inexistente")

    def test_ruta_protegida_sin_token(self, client):
        """Acceso a ruta protegida sin token retorna 401"""
        res = client.get("/usuarios/me")
        assert res.status_code == 401
        print("\n✔ Ruta protegida rechaza sin token")

    def test_ruta_protegida_con_token(self, client, token_admin):
        """Acceso a ruta protegida con token valido retorna 200"""
        res = client.get(
            "/usuarios/me",
            headers=auth_headers(token_admin)
        )
        assert res.status_code == 200
        assert res.json()["email"] == "admin@test.com"
        print("\n✔ Ruta protegida acepta token valido")

    def test_token_invalido(self, client):
        """Token invalido retorna 401"""
        res = client.get(
            "/usuarios/me",
            headers={"Authorization": "Bearer token_inventado_falso"}
        )
        assert res.status_code == 401
        print("\n✔ Token invalido es rechazado correctamente")


class TestCambiarPassword:
    """Pruebas del cambio de contraseña"""

    def test_cambiar_password_exitoso(self, client, token_admin):
        """Cambio de contraseña con datos correctos retorna 200"""
        res = client.post(
            "/auth/cambiar-password",
            json={
                "password_actual": "Admin1234*",
                "password_nuevo":  "NuevoPass9*",
            },
            headers=auth_headers(token_admin),
        )
        assert res.status_code == 200
        print("\n✔ Contraseña cambiada exitosamente")

    def test_cambiar_password_actual_incorrecta(self, client, token_admin):
        """Cambio con password actual incorrecta retorna 400"""
        res = client.post(
            "/auth/cambiar-password",
            json={
                "password_actual": "PasswordMal",
                "password_nuevo":  "NuevoPass9*",
            },
            headers=auth_headers(token_admin),
        )
        assert res.status_code == 400
        print("\n✔ Cambio rechazado con password actual incorrecta")

    def test_cambiar_password_nueva_insegura(self, client, token_admin):
        """Nueva password que no cumple requisitos retorna 422"""
        res = client.post(
            "/auth/cambiar-password",
            json={
                "password_actual": "Admin1234*",
                "password_nuevo":  "abc",
            },
            headers=auth_headers(token_admin),
        )
        assert res.status_code == 422
        print("\n✔ Password nueva insegura es rechazada")