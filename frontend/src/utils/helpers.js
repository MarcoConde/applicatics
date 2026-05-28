import {
  format,
  formatDistanceToNow,
  parseISO,
  differenceInDays,
} from "date-fns";
import { es } from "date-fns/locale";

// Formatear fecha  →  25/05/2024
export const formatFecha = (fecha) => {
  if (!fecha) return "—";
  try {
    return format(parseISO(fecha), "dd/MM/yyyy", { locale: es });
  } catch {
    return "—";
  }
};

// Fecha relativa  →  "hace 2 días"
export const formatFechaRelativa = (fecha) => {
  if (!fecha) return "—";
  try {
    return formatDistanceToNow(parseISO(fecha), {
      addSuffix: true,
      locale: es,
    });
  } catch {
    return "—";
  }
};

// Días que faltan para una fecha
export const diasRestantes = (fechaFin) => {
  if (!fechaFin) return null;
  try {
    return differenceInDays(parseISO(fechaFin), new Date());
  } catch {
    return null;
  }
};

// Color del badge según estado del proyecto
export const colorEstadoProyecto = (estado) => {
  const mapa = {
    planificacion: "badge-info",
    en_progreso: "badge-warning",
    completado: "badge-success",
    cancelado: "badge-danger",
    pausado: "badge-gray",
  };
  return mapa[estado] || "badge-gray";
};

// Texto legible del estado
export const textoEstado = (estado) => {
  const mapa = {
    planificacion: "Planificación",
    en_progreso: "En Progreso",
    completado: "Completado",
    cancelado: "Cancelado",
    pausado: "Pausado",
    pendiente: "Pendiente",
    en_revision: "En Revisión",
  };
  return mapa[estado] || estado;
};

// Color según nivel de riesgo RL
export const colorRiesgo = (nivel) => {
  const mapa = {
    bajo: "badge-success",
    medio: "badge-warning",
    alto: "badge-danger",
  };
  return mapa[nivel] || "badge-gray";
};

// Color según severidad de incidencia
export const colorSeveridad = (sev) => {
  const mapa = {
    baja: "badge-success",
    media: "badge-warning",
    alta: "badge-danger",
    critica: "badge-danger",
  };
  return mapa[sev] || "badge-gray";
};

// Texto del rol en español
export const textoRol = (rol) => {
  const mapa = {
    admin: "Administrador",
    jefe: "Jefe de Proyecto",
    desarrollador: "Desarrollador",
    analista: "Analista de Datos",
    invitado: "Invitado",
  };
  return mapa[rol] || rol;
};

// Dos letras del nombre para el avatar  →  "MR"
export const iniciales = (nombre) => {
  if (!nombre) return "U";
  return nombre
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
};

// Cortar texto largo  →  "Este es un texto lar..."
export const truncar = (texto, max = 60) => {
  if (!texto) return "";
  return texto.length > max ? texto.slice(0, max) + "..." : texto;
};

// Calculate average progress of an array of tasks
export const calcularAvance = (tareas = []) => {
  if (!tareas.length) return 0;
  const suma = tareas.reduce((acc, t) => acc + (t.avance_pct || 0), 0);
  return Math.round(suma / tareas.length);
};
