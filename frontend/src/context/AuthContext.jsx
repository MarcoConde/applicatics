import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import axiosInstance from "../api/axiosInstance";

// Crear el contexto
const AuthContext = createContext(null);

// ─────────────────────────────────────────────────────────────
// AuthProvider — envuelve toda la aplicación
// Guarda el estado del usuario logueado y lo comparte
// con cualquier componente que lo necesite
// ─────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Al iniciar la app, si hay un token guardado,
  // obtener los datos del usuario automáticamente
  useEffect(() => {
    const inicializar = async () => {
      const tokenGuardado = localStorage.getItem("token");
      if (tokenGuardado) {
        try {
          const res = await axiosInstance.get("/usuarios/me");
          setUsuario(res.data);
        } catch {
          // Token inválido o expirado — limpiar
          localStorage.removeItem("token");
        }
      }
      setCargando(false);
    };
    inicializar();
  }, []);

  // Función de login
  const login = useCallback(async (email, password) => {
    // FastAPI espera los datos de login como FormData
    const formData = new FormData();
    formData.append("username", email);
    formData.append("password", password);

    const res = await axiosInstance.post("/auth/login", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    const { access_token, usuario: datosUsuario } = res.data;

    // Guardar token en el navegador
    localStorage.setItem("token", access_token);
    setUsuario(datosUsuario);

    return datosUsuario;
  }, []);

  // Función de logout
  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setUsuario(null);
  }, []);

  // Actualizar datos del usuario sin hacer login de nuevo
  const actualizarUsuario = useCallback((nuevosDatos) => {
    setUsuario((prev) => ({ ...prev, ...nuevosDatos }));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        cargando,
        login,
        logout,
        actualizarUsuario,
        estaAutenticado: !!localStorage.getItem("token"),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

//Custom hook to use context easily
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
};
