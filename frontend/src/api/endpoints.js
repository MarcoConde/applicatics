// ─────────────────────────────────────────────────────────────
// ENDPOINTS DE LA API
// Todas las rutas del backend organizadas por módulo
// Uso: import { API } from '../api/endpoints'
//      axiosInstance.get(API.proyectos.listar)
// ─────────────────────────────────────────────────────────────

export const API = {
  auth: {
    login: "/auth/login",
    cambiarPassword: "/auth/cambiar-password",
    me: "/usuarios/me",
  },

  usuarios: {
    listar: "/usuarios",
    crear: "/usuarios",
    obtener: (id) => `/usuarios/${id}`,
    actualizar: (id) => `/usuarios/${id}`,
    eliminar: (id) => `/usuarios/${id}`,
    actualizarPerfil: "/usuarios/me/perfil",
  },

  proyectos: {
    listar: "/proyectos",
    crear: "/proyectos",
    obtener: (id) => `/proyectos/${id}`,
    actualizar: (id) => `/proyectos/${id}`,
    eliminar: (id) => `/proyectos/${id}`,
    desarrolladores: (id) => `/proyectos/${id}/desarrolladores`,
    asignar: (id) => `/proyectos/${id}/desarrolladores`,
  },

  tareas: {
    listar: "/tareas",
    crear: "/tareas",
    obtener: (id) => `/tareas/${id}`,
    actualizar: (id) => `/tareas/${id}`,
    eliminar: (id) => `/tareas/${id}`,
    porProyecto: (pid) => `/tareas/proyecto/${pid}`,
    subirArchivo: (id) => `/tareas/${id}/archivos`,
  },

  incidencias: {
    listar: "/incidencias",
    crear: "/incidencias",
    obtener: (id) => `/incidencias/${id}`,
    actualizar: (id) => `/incidencias/${id}`,
    porProyecto: (pid) => `/incidencias/proyecto/${pid}`,
  },

  prediccion: {
    predecir: (pid) => `/prediccion/${pid}`,
    historial: (pid) => `/prediccion/${pid}/historial`,
    reentrenar: "/prediccion/reentrenar",
  },

  reportes: {
    resumen: "/reportes/resumen",
    proyecto: (id) => `/reportes/proyecto/${id}`,
    exportar: (id) => `/reportes/proyecto/${id}/exportar`,
  },
};
