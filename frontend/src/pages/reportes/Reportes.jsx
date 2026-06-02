import React, { useState, useEffect } from 'react'
import axiosInstance from '../../api/axiosInstance'
import Spinner from '../../components/ui/Spinner'
import BarraProgreso from '../../components/ui/BarraProgreso'
import {
  colorEstadoProyecto, textoEstado,
  colorRiesgo, formatFecha,
} from '../../utils/helpers'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie,
  Cell, LineChart, Line, Legend,
} from 'recharts'
import { MdDownload, MdRefresh } from 'react-icons/md'
import { toast } from 'react-toastify'

const COLORES = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6']

const Reportes = () => {
  const [datos, setDatos]       = useState(null)
  const [cargando, setCargando] = useState(true)

  const cargar = async () => {
    setCargando(true)
    try {
      const res = await axiosInstance.get('/reportes/resumen')
      setDatos(res.data)
    } catch {
      toast.error('Error al cargar reportes')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [])

  if (cargando) return <Spinner texto="Generando reportes..." />
  if (!datos)   return null

  const {
    total_proyectos, proyectos_en_progreso,
    total_tareas, tareas_retrasadas,
    incidencias_abiertas, proyectos_riesgo_alto,
    proyectos_recientes = [],
    distribucion_estados = [],
    avance_por_proyecto = [],
  } = datos

  return (
    <div className="space-y-6">

      {/* Cabecera */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Reportes</h1>
          <p className="text-secondary-400 text-sm mt-1">
            Resumen ejecutivo del sistema Applicatics
          </p>
        </div>
        <button
          onClick={cargar}
          className="btn-secondary flex items-center gap-2"
        >
          <MdRefresh size={18} /> Actualizar
        </button>
      </div>

      {/* KPIs resumen */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          ['Total proyectos',    total_proyectos,        'bg-blue-50   text-blue-700'],
          ['En progreso',        proyectos_en_progreso,  'bg-purple-50 text-purple-700'],
          ['Total tareas',       total_tareas,           'bg-green-50  text-green-700'],
          ['Tareas retrasadas',  tareas_retrasadas,      'bg-amber-50  text-amber-700'],
          ['Incidencias abiertas',incidencias_abiertas,  'bg-red-50    text-red-700'],
          ['Riesgo alto (RL)',   proyectos_riesgo_alto,  'bg-red-50    text-red-700'],
        ].map(([label, val, cls]) => (
          <div key={label} className={`card ${cls} border-0`}>
            <p className="text-xs font-medium uppercase tracking-wider
                          opacity-70">{label}</p>
            <p className="text-3xl font-bold mt-1">{val}</p>
          </div>
        ))}
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Avance por proyecto */}
        <div className="card">
          <h3 className="section-title">Avance por Proyecto (%)</h3>
          {avance_por_proyecto.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={avance_por_proyecto}
                        margin={{ top: 5, right: 10, left: 0, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="nombre"
                  tick={{ fontSize: 11 }}
                  angle={-30}
                  textAnchor="end"
                  tickFormatter={v => v.slice(0, 14)}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  domain={[0, 100]}
                  tickFormatter={v => `${v}%`}
                />
                <Tooltip formatter={v => [`${v}%`, 'Avance']} />
                <Bar dataKey="avance" fill="#3b82f6" radius={[4,4,0,0]}>
                  {avance_por_proyecto.map((_, i) => (
                    <Cell key={i}
                          fill={_ .avance >= 80
                            ? '#10b981'
                            : _.avance >= 40
                            ? '#f59e0b' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-secondary-400 text-sm text-center py-12">
              Sin datos
            </p>
          )}
        </div>

        {/* Distribución de estados */}
        <div className="card">
          <h3 className="section-title">Distribución por Estado</h3>
          {distribucion_estados.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={distribucion_estados}
                  dataKey="cantidad"
                  nameKey="estado"
                  cx="50%" cy="50%"
                  outerRadius={90}
                  label={({ estado, percent }) =>
                    `${textoEstado(estado)} ${(percent*100).toFixed(0)}%`
                  }
                  labelLine={false}
                >
                  {distribucion_estados.map((_, i) => (
                    <Cell key={i} fill={COLORES[i % COLORES.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, n) => [v, textoEstado(n)]} />
                <Legend formatter={v => textoEstado(v)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-secondary-400 text-sm text-center py-12">
              Sin datos
            </p>
          )}
        </div>
      </div>

      {/* Tabla detallada de proyectos */}
      <div className="card">
        <h3 className="section-title">Detalle de Proyectos</h3>
        {proyectos_recientes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Proyecto','Estado','Avance',
                    'Fecha fin','Riesgo RL'].map(h => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {proyectos_recientes.map(p => (
                  <tr key={p.id} className="table-row-hover">
                    <td className="table-cell font-medium
                                   text-secondary-800">
                      {p.titulo}
                    </td>
                    <td className="table-cell">
                      <span className={colorEstadoProyecto(p.estado)}>
                        {textoEstado(p.estado)}
                      </span>
                    </td>
                    <td className="table-cell w-40">
                      <BarraProgreso valor={p.avance || 0} />
                    </td>
                    <td className="table-cell text-sm">
                      {formatFecha(p.fecha_fin_plan)}
                    </td>
                    <td className="table-cell">
                      {p.nivel_riesgo
                        ? <span className={colorRiesgo(p.nivel_riesgo)}>
                            {p.nivel_riesgo}
                          </span>
                        : <span className="text-secondary-300">
                            Sin predecir
                          </span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-secondary-400 text-sm text-center py-8">
            No hay proyectos registrados
          </p>
        )}
      </div>

      {/* Resumen ejecutivo para imprimir */}
      <div className="card bg-secondary-800 text-white border-0">
        <h3 className="text-lg font-semibold mb-3">
          Resumen ejecutivo — Applicatics Bolivia
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {[
            ['Proyectos activos', proyectos_en_progreso],
            ['Tasa de retraso',
              total_tareas > 0
                ? `${((tareas_retrasadas/total_tareas)*100).toFixed(1)}%`
                : '0%'],
            ['Incidencias pendientes', incidencias_abiertas],
            ['Proyectos riesgo alto', proyectos_riesgo_alto],
          ].map(([label, val]) => (
            <div key={label}
                 className="bg-secondary-700 rounded-lg p-3">
              <p className="text-secondary-300 text-xs">{label}</p>
              <p className="text-2xl font-bold text-white mt-1">{val}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Reportes