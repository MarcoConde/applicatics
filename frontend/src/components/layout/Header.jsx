import { useLocation } from "react-router-dom";
import { MdNotifications, MdSearch } from "react-icons/md";
import { useAuth } from "../../context/AuthContext";
import { textoRol } from "../../utils/helpers";

const TITULOS = {
  "/dashboard": "Dashboard",
  "/proyectos": "Proyectos",
  "/tareas": "Tareas",
  "/cronograma": "Cronograma",
  "/incidencias": "Incidencias",
  "/prediccion": "Predicción de Riesgo — RL",
  "/reportes": "Reportes",
  "/usuarios": "Gestión de Usuarios",
  "/perfil": "Mi Perfil",
  "/configuracion": "Configuración del Sistema",
};

const Header = () => {
  const { pathname } = useLocation();
  const { usuario } = useAuth();
  const titulo = TITULOS[pathname] || "Applicatics";

  return (
    <header
      className="bg-white border-b border-secondary-200 px-6
                 flex items-center justify-between h-16
                 sticky top-0 z-10 flex-shrink-0"
    >
      {/* Título de la página actual */}
      <div>
        <h2 className="text-lg font-semibold text-secondary-800 leading-tight">
          {titulo}
        </h2>
        <p className="text-xs text-secondary-400">
          Sistema de Administración de Proyectos
        </p>
      </div>

      {/* Acciones del header */}
      <div className="flex items-center gap-3">
        {/* Buscador */}
        <div className="relative hidden md:block">
          <MdSearch
            className="absolute left-3 top-1/2 -translate-y-1/2
                       text-secondary-400"
            size={16}
          />
          <input
            type="text"
            placeholder="Buscar..."
            className="pl-8 pr-4 py-1.5 text-sm bg-secondary-50
                       border border-secondary-200 rounded-lg w-48
                       focus:outline-none focus:ring-2
                       focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        {/* Notificaciones */}
        <button
          className="relative p-2 rounded-lg hover:bg-secondary-100
                     text-secondary-500 transition-colors"
        >
          <MdNotifications size={20} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2
                       bg-red-500 rounded-full"
          />
        </button>

        {/* Info del usuario */}
        <div className="hidden md:flex items-center gap-2">
          <span className="text-sm text-secondary-600">
            {usuario?.nombre_completo}
          </span>
          <span className="badge-info">{textoRol(usuario?.rol)}</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
