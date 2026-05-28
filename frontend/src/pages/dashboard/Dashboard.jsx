import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import axiosInstance from "../../api/axiosInstance";
import TarjetaKPI from "../../components/ui/TarjetaKPI";
import BarraProgreso from "../../components/ui/BarraProgreso";
import Spinner from "../../components/ui/Spinner";
import {
  formatFecha,
  colorEstadoProyecto,
  textoEstado,
  colorRiesgo,
} from "../../utils/helpers";
import {
  MdFolder,
  MdTask,
  MdBugReport,
  MdWarning,
  MdTrendingUp,
  MdPsychology,
} from "react-icons/md";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORES = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

const Dashboard = () => {
  const { usuario } = useAuth();
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    axiosInstance
      .get("/reportes/resumen")
      .then((r) => setDatos(r.data))
      .catch(() => setDatos({}))
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return <Spinner texto="Cargando dashboard..." />;

  // Valores por defecto mientras el backend no esté listo
  const d = {
    total_proyectos: datos?.total_proyectos ?? 0,
    proyectos_en_progreso: datos?.proyectos_en_progreso ?? 0,
    total_tareas: datos?.total_tareas ?? 0,
    tareas_retrasadas: datos?.tareas_retrasadas ?? 0,
    incidencias_abiertas: datos?.incidencias_abiertas ?? 0,
    proyectos_riesgo_alto: datos?.proyectos_riesgo_alto ?? 0,
    proyectos_recientes: datos?.proyectos_recientes ?? [],
    distribucion_estados: datos?.distribucion_estados ?? [],
    avance_por_proyecto: datos?.avance_por_proyecto ?? [],
  };

  return (
    <div className="space-y-6">
      {/* Saludo personalizado */}
      <div
        className="bg-gradient-to-r from-primary-600 to-primary-800
                   rounded-xl p-6 text-white"
      >
        <h3 className="text-xl font-semibold">
          Hola, {usuario?.nombre_completo?.split(" ")[0]} 👋
        </h3>
        <p className="text-primary-100 text-sm mt-1">
          Aquí tienes el resumen del estado actual de todos los proyectos en
          Applicatics Bolivia
        </p>
      </div>

      {/* Tarjetas KPI */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3
                      gap-4"
      >
        <TarjetaKPI
          titulo="Total de proyectos"
          valor={d.total_proyectos}
          icono={MdFolder}
          color="blue"
        />
        <TarjetaKPI
          titulo="Proyectos en progreso"
          valor={d.proyectos_en_progreso}
          icono={MdTrendingUp}
          color="purple"
        />
        <TarjetaKPI
          titulo="Total de tareas"
          valor={d.total_tareas}
          icono={MdTask}
          color="green"
        />
        <TarjetaKPI
          titulo="Tareas retrasadas"
          valor={d.tareas_retrasadas}
          icono={MdWarning}
          color="amber"
        />
        <TarjetaKPI
          titulo="Incidencias abiertas"
          valor={d.incidencias_abiertas}
          icono={MdBugReport}
          color="red"
        />
        <TarjetaKPI
          titulo="Proyectos riesgo alto (RL)"
          valor={d.proyectos_riesgo_alto}
          icono={MdPsychology}
          color="red"
        />
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de avance */}
        <div className="card">
          <h4 className="section-title">Avance por Proyecto</h4>
          {d.avance_por_proyecto.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={d.avance_por_proyecto}
                margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="nombre"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => v.slice(0, 10)}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip formatter={(v) => [`${v}%`, "Avance"]} />
                <Bar dataKey="avance" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div
              className="flex items-center justify-center h-48
                            text-secondary-400 text-sm"
            >
              No hay proyectos aún
            </div>
          )}
        </div>

        {/* Gráfico de estados */}
        <div className="card">
          <h4 className="section-title">Estado de Proyectos</h4>
          {d.distribucion_estados.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={d.distribucion_estados}
                  dataKey="cantidad"
                  nameKey="estado"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ estado, percent }) =>
                    `${textoEstado(estado)} ${(percent * 100).toFixed(0)}%`
                  }
                  labelLine={false}
                >
                  {d.distribucion_estados.map((_, i) => (
                    <Cell key={i} fill={COLORES[i % COLORES.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, n) => [v, textoEstado(n)]} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div
              className="flex items-center justify-center h-48
                            text-secondary-400 text-sm"
            >
              Sin datos de estados
            </div>
          )}
        </div>
      </div>

      {/* Tabla proyectos recientes */}
      <div className="card">
        <h4 className="section-title">Proyectos Recientes</h4>
        {d.proyectos_recientes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {[
                    "Proyecto",
                    "Estado",
                    "Avance",
                    "Fecha fin",
                    "Riesgo RL",
                  ].map((h) => (
                    <th key={h} className="table-header">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.proyectos_recientes.map((p) => (
                  <tr key={p.id} className="table-row-hover">
                    <td
                      className="table-cell font-medium
                                   text-secondary-800"
                    >
                      {p.titulo}
                    </td>
                    <td className="table-cell">
                      <span className={colorEstadoProyecto(p.estado)}>
                        {textoEstado(p.estado)}
                      </span>
                    </td>
                    <td className="table-cell w-36">
                      <BarraProgreso valor={p.avance || 0} />
                    </td>
                    <td className="table-cell">
                      {formatFecha(p.fecha_fin_plan)}
                    </td>
                    <td className="table-cell">
                      {p.nivel_riesgo ? (
                        <span className={colorRiesgo(p.nivel_riesgo)}>
                          {p.nivel_riesgo}
                        </span>
                      ) : (
                        <span className="text-secondary-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-secondary-400 text-sm text-center py-8">
            No hay proyectos registrados todavía
          </p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
