import axios from "axios";

// ─────────────────────────────────────────────────────────────
// CONFIGURACIÓN BASE
// import.meta.env.VITE_API_URL lee la variable del archivo .env
// Si no existe esa variable, usa 'http://localhost:8000' por defecto
// ─────────────────────────────────────────────────────────────
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000, // Si el servidor no responde en 15 segundos, cancela
});

// ─────────────────────────────────────────────────────────────
// INTERCEPTOR DE SOLICITUD (REQUEST)
// Se ejecuta ANTES de enviar cada solicitud al servidor
// Su trabajo: agregar el token JWT al header automáticamente
// ─────────────────────────────────────────────────────────────
axiosInstance.interceptors.request.use(
  (config) => {
    // Leer el token guardado en el navegador
    const token = localStorage.getItem("token");

    // Si existe un token, agregarlo al header de la solicitud
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config; // Continuar con la solicitud
  },
  (error) => {
    // Si algo falla antes de enviar, rechazar la promesa
    return Promise.reject(error);
  },
);

// ─────────────────────────────────────────────────────────────
// INTERCEPTOR DE RESPUESTA (RESPONSE)
// Se ejecuta DESPUÉS de recibir cada respuesta del servidor
// Su trabajo: detectar errores y actuar según el código HTTP
// ─────────────────────────────────────────────────────────────
axiosInstance.interceptors.response.use(
  (response) => {
    // Si la respuesta es exitosa (código 200-299), devolverla normal
    return response;
  },
  (error) => {
    const codigoError = error.response?.status;

    if (codigoError === 401) {
      // 401 = No autorizado = el token expiró o es inválido
      // Eliminar el token del navegador y redirigir al login
      localStorage.removeItem("token");
      window.location.href = "/login";
    }

    if (codigoError === 403) {
      // 403 = Prohibido = el usuario no tiene permiso para esto
      console.warn("No tienes permiso para realizar esta acción");
    }

    if (codigoError === 500) {
      // 500 = Error interno del servidor
      console.error("Error interno del servidor");
    }

    // En todos los casos de error, rechazar la promesa
    // para que cada pantalla pueda manejar el error localmente
    return Promise.reject(error);
  },
);

export default axiosInstance;
