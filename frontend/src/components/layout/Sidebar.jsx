import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { iniciales } from "../../utils/helpers";
import {
  MdDashboard,
  MdFolder,
  MdTask,
  MdCalendarToday,
  MdBugReport,
  MdPeople,
  MdBarChart,
  MdPsychology,
  MdSettings,
  MdLogout,
  MdChevronLeft,
  MdChevronRight,
  MdPerson,
} from "react-icons/md";

// Todos los items de navegación con los roles que pueden verlos
const NAV_ITEMS = [
  {
    to: "/dashboard",
    icono: MdDashboard,
    label: "Dashboard",
    roles: ["admin", "jefe", "desarrollador", "analista", "invitado"],
  },
  {
    to: "/proyectos",
    icono: MdFolder,
    label: "Proyectos",
    roles: ["admin", "jefe", "desarrollador", "analista", "invitado"],
  },
  {
    to: "/tareas",
    icono: MdTask,
    label: "Tareas",
    roles: ["admin", "jefe", "desarrollador"],
  },
  {
    to: "/cronograma",
    icono: MdCalendarToday,
    label: "Cronograma",
    roles: ["admin", "jefe", "desarrollador"],
  },
  {
    to: "/incidencias",
    icono: MdBugReport,
    label: "Incidencias",
    roles: ["admin", "jefe", "desarrollador"],
  },
  {
    to: "/prediccion",
    icono: MdPsychology,
    label: "Predicción RL",
    roles: ["admin", "jefe", "analista"],
  },
  {
    to: "/reportes",
    icono: MdBarChart,
    label: "Reportes",
    roles: ["admin", "jefe", "analista"],
  },
  {
    to: "/usuarios",
    icono: MdPeople,
    label: "Usuarios",
    roles: ["admin"],
  },
  {
    to: "/perfil",
    icono: MdPerson,
    label: "Mi Perfil",
    roles: ["admin", "jefe", "desarrollador", "analista", "invitado"],
  },
  {
    to: "/configuracion",
    icono: MdSettings,
    label: "Configuración",
    roles: ["admin"],
  },
];

// Componente individual de cada item del menú
const NavItem = ({ to, icono: Icono, label, colapsado }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all
       duration-200 text-sm font-medium
       ${
         isActive
           ? "bg-primary-600 text-white shadow-sm"
           : "text-secondary-400 hover:bg-secondary-700 hover:text-white"
       }`
    }
  >
    <Icono size={20} className="flex-shrink-0" />
    {!colapsado && <span className="truncate">{label}</span>}
  </NavLink>
);

const Sidebar = () => {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const [colapsado, setColapsado] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Solo mostrar los items que el rol del usuario puede ver
  const itemsFiltrados = NAV_ITEMS.filter((item) =>
    item.roles.includes(usuario?.rol),
  );

  return (
    <aside
      className={`flex flex-col bg-secondary-800 text-white transition-all
                  duration-300 ${colapsado ? "w-16" : "w-64"}
                  min-h-screen flex-shrink-0`}
    >
      {/* Logo y botón colapsar */}
      <div
        className="flex items-center justify-between p-4
                      border-b border-secondary-700 h-16"
      >
        {!colapsado && (
          <div>
            <h1 className="text-base font-bold text-white leading-tight">
              Applicatics
            </h1>
            <p className="text-xs text-secondary-400">La Paz — Bolivia</p>
          </div>
        )}
        <button
          onClick={() => setColapsado(!colapsado)}
          className="p-1.5 rounded-lg hover:bg-secondary-700
                     text-secondary-400 hover:text-white transition-colors
                     flex-shrink-0"
        >
          {colapsado ? (
            <MdChevronRight size={20} />
          ) : (
            <MdChevronLeft size={20} />
          )}
        </button>
      </div>
      {/* Avatar y nombre del usuario */}
      <div
        className={`flex items-center gap-3 p-4
                    border-b border-secondary-700
                    ${colapsado ? "justify-center" : ""}`}
      >
        <div
          className="w-9 h-9 rounded-full bg-primary-500 flex items-center
                     justify-center text-white text-sm font-semibold
                     flex-shrink-0 overflow-hidden"
        >
          {usuario?.foto_url ? (
            <img
              src={usuario.foto_url}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            iniciales(usuario?.nombre_completo)
          )}
        </div>
        {!colapsado && (
          <div className="overflow-hidden">
            <p className="text-sm font-medium text-white truncate">
              {usuario?.nombre_completo}
            </p>
            <p className="text-xs text-secondary-400 capitalize">
              {usuario?.rol}
            </p>
          </div>
        )}
      </div>
      {/* Menú de navegación */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {itemsFiltrados.map((item) => (
          <NavItem key={item.to} {...item} colapsado={colapsado} />
        ))}
      </nav>
      Logout Button
      <div className="p-3 border-t border-secondary-700">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5
                     rounded-lg text-secondary-400 hover:bg-red-600
                     hover:text-white transition-all duration-200
                     text-sm font-medium"
        >
          <MdLogout size={20} className="flex-shrink-0" />
          {!colapsado && <span>Cerrar sesión</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
