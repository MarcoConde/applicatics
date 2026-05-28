import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// ─────────────────────────────────────────────────────────────
// ProtectedRoute
// Protege las rutas que requieren autenticación
// rolesPermitidos: array de roles que pueden acceder
// Si está vacío, cualquier usuario autenticado puede pasar
// ─────────────────────────────────────────────────────────────
const ProtectedRoute = ({ rolesPermitidos = [] }) => {
  const { estaAutenticado, usuario, cargando } = useAuth();

  // Mientras verifica el token, mostrar pantalla de carga
  if (cargando) {
    return (
      <div
        className="flex items-center justify-center min-h-screen
                      bg-secondary-50"
      >
        <div className="text-center">
          <div
            className="animate-spin rounded-full h-12 w-12
                          border-b-2 border-primary-600 mx-auto mb-4"
          />
          <p className="text-secondary-500 text-sm">Verificando sesión...</p>
        </div>
      </div>
    );
  }

  // Si no está autenticado → ir al login
  if (!estaAutenticado) {
    return <Navigate to="/login" replace />;
  }

  // Si es su primer login y no está en la página de cambio
  if (
    usuario?.primer_login &&
    window.location.pathname !== "/cambiar-password"
  ) {
    return <Navigate to="/cambiar-password" replace />;
  }

  // Si se especificaron roles y el usuario no tiene el rol requerido
  if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(usuario?.rol)) {
    return <Navigate to="/dashboard" replace />;
  }

  // All OK — show requested page
  return <Outlet />;
};

export default ProtectedRoute;
