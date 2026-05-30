import React, { useState, useEffect } from 'react'
import axiosInstance from '../../api/axiosInstance'
import Spinner from '../../components/ui/Spinner'
import TablaVacia from '../../components/ui/TablaVacia'
import { colorRiesgo } from '../../utils/helpers'
import {
  MdPsychology, MdRefresh, MdWarning,
  MdCheckCircle, MdInfo,
} from 'react-icons/md'
import { toast } from 'react-toastify'
import {
  RadialBarChart, RadialBar, ResponsiveContainer,
  Tooltip,
} from 'recharts'

const NivelRiesgoIcono = ({ nivel }) => {
  if (nivel === 'alto')  return <MdWarning size={24} className="text-red-500" />
  if (nivel === 'medio') return <MdInfo    size={24} className="text-amber-500" />
  return <MdCheckCircle size={24} className="text-emerald-500" />
}

const Prediccion = () => {
  const [proyectos, setProyectos]       = useState([])
  const [proyectoSel, setProyectoSel]   = useState('')
  const [resultado, setResultado]        = useState(null)
  const [historial, setHistorial]        = useState([])
  const [cargando, setCargando]          = useState(false)
  const [cargandoProyectos, setCargandoProyectos] = useState(true)

  useEffect(() => {
    axiosInstance.get('/proyectos')
      .then(r => setProyectos(r.data))
      .catch(() => toast.error('Error al cargar proyectos'))
      .finally(() => setCargandoProyectos(false))
  }, [])

  const cargarHistorial = async (id) => {
    try {
      const res = await axiosInstance.get(`/prediccion/${id}/historial`)
      setHistorial(res.data)
    } catch {
      setHistorial([])
    }
  }

  const handlePredecir = async () => {
    if (!proyectoSel) {
      toast.warning('Selecciona un proyecto primero')
      return
    }
    setCargando(true)
    try {
      const res = await axiosInstance.get(`/prediccion/${proyectoSel}`)
      setResultado(res.data)
      await cargarHistorial(proyectoSel)
      toast.success('Predicción calculada correctamente')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al calcular predicción')
    } finally {
      setCargando(false)
    }
  }

  const colorGrafico = resultado?.nivel_riesgo === 'alto'
    ? '#ef4444'
    : resultado?.nivel_riesgo === 'medio'
    ? '#f59e0b' : '#10b981'

  if (cargandoProyectos) return <Spinner texto="Cargando proyectos..." />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Predicción de Riesgo — RL</h1>
        <p className="text-secondary-400 text-sm mt-1">
          Modelo de Regresión Logística para predecir retrasos en proyectos
        </p>
      </div>

      {/* Selector de proyecto */}
      <div className="card">
        <h3 className="section-title">Seleccionar proyecto</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            className="input-field flex-1"
            value={proyectoSel}
            onChange={e => {
              setProyectoSel(e.target.value)
              setResultado(null)
              if (e.target.value) cargarHistorial(e.target.value)
            }}
          >
            <option value="">Selecciona un proyecto...</option>
            {proyectos.map(p => (
              <option key={p.id} value={p.id}>{p.titulo}</option>
            ))}
          </select>
          <button
            onClick={handlePredecir}
            disabled={cargando || !proyectoSel}
            className="btn-primary flex items-center gap-2 px-6"
          >
            {cargando ? (
              <>
                <span className="animate-spin rounded-full h-4 w-4
                                 border-b-2 border-white" />
                Calculando...
              </>
            ) : (
              <>
                <MdPsychology size={20} />
                Predecir riesgo
              </>
            )}
          </button>
        </div>
      </div>

      {/* Resultado */}
      {resultado && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Gráfico y resultado principal */}
          <div className="card text-center">
            <h3 className="section-title">Resultado de la predicción</h3>
            <p className="text-lg font-semibold text-secondary-700 mb-4">
              {resultado.proyecto_titulo}
            </p>

            {/* Medidor circular */}
            <div className="relative h-48">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  cx="50%" cy="80%"
                  innerRadius="60%" outerRadius="100%"
                  startAngle={180} endAngle={0}
                  data={[{
                    name: 'Riesgo',
                    value: resultado.porcentaje,
                    fill: colorGrafico,
                  }]}
                >
                  <RadialBar dataKey="value" cornerRadius={10} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center
                              justify-end pb-4">
                <NivelRiesgoIcono nivel={resultado.nivel_riesgo} />
                <p className="text-3xl font-bold mt-1"
                   style={{ color: colorGrafico }}>
                  {resultado.porcentaje}%
                </p>
                <span className={`${colorRiesgo(resultado.nivel_riesgo)}
                                  mt-1 text-sm`}>
                  Riesgo {resultado.nivel_riesgo}
                </span>
              </div>
            </div>

            {/* Interpretación */}
            <div className={`mt-4 p-3 rounded-lg text-sm text-left
              ${resultado.nivel_riesgo === 'alto'
                ? 'bg-red-50 border border-red-200 text-red-700'
                : resultado.nivel_riesgo === 'medio'
                ? 'bg-amber-50 border border-amber-200 text-amber-700'
                : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
              }`}>
              {resultado.interpretacion}
            </div>
          </div>

          {/* Variables y recomendaciones */}
          <div className="space-y-4">
            {/* Variables del modelo */}
            <div className="card">
              <h4 className="section-title">Variables analizadas</h4>
              <div className="space-y-2">
                {[
                  ['Avance actual', `${resultado.features.avance_pct}%`],
                  ['Avance esperado', `${resultado.features.avance_esperado}%`],
                  ['Diferencia', `${resultado.features.diferencia_avance}%`],
                  ['Días transcurridos', resultado.features.dias_transcurridos],
                  ['Días totales', resultado.features.dias_totales],
                  ['Tareas total', resultado.features.tareas_total],
                  ['Tareas completadas', resultado.features.tareas_completadas],
                  ['Tareas retrasadas', resultado.features.tareas_retrasadas],
                  ['Incidencias abiertas', resultado.features.incidencias_abiertas],
                ].map(([label, valor]) => (
                  <div key={label}
                       className="flex justify-between items-center
                                  py-1.5 border-b border-secondary-100
                                  last:border-0">
                    <span className="text-sm text-secondary-600">{label}</span>
                    <span className="text-sm font-medium text-secondary-800">
                      {valor}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recomendaciones */}
            <div className="card">
              <h4 className="section-title">Recomendaciones</h4>
              <ul className="space-y-2">
                {resultado.recomendaciones.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm
                                         text-secondary-700">
                    <span className="text-primary-500 mt-0.5 flex-shrink-0">
                      →
                    </span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Historial */}
      {historial.length > 0 && (
        <div className="card">
          <h3 className="section-title">
            Historial de predicciones
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Fecha','Probabilidad','Nivel riesgo',
                    'Avance real','Tareas retrasadas'].map(h => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {historial.map(h => (
                  <tr key={h.id} className="table-row-hover">
                    <td className="table-cell text-xs">
                      {new Date(h.calculado_en).toLocaleString('es-BO')}
                    </td>
                    <td className="table-cell font-medium">
                      {h.porcentaje}%
                    </td>
                    <td className="table-cell">
                      <span className={colorRiesgo(h.nivel_riesgo)}>
                        {h.nivel_riesgo}
                      </span>
                    </td>
                    <td className="table-cell">
                      {h.features?.avance_pct ?? '—'}%
                    </td>
                    <td className="table-cell">
                      {h.features?.tareas_retrasadas ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!resultado && proyectos.length === 0 && (
        <div className="card">
          <TablaVacia mensaje="No hay proyectos disponibles para predecir" />
        </div>
      )}
    </div>
  )
}

export default Prediccion