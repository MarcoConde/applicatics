import React, { useState, useEffect } from 'react'
import axiosInstance from '../../api/axiosInstance'
import Spinner from '../../components/ui/Spinner'
import TablaVacia from '../../components/ui/TablaVacia'
import { formatFecha, colorEstadoProyecto, textoEstado } from '../../utils/helpers'
import { MdCalendarToday, MdWarning } from 'react-icons/md'
import { toast } from 'react-toastify'

const BarraCronograma = ({ inicio, fin, hoy, completada }) => {
  if (!inicio || !fin) return null

  const dInicio = new Date(inicio)
  const dFin    = new Date(fin)
  const dHoy    = new Date(hoy)

  const total        = dFin - dInicio
  const transcurrido = Math.min(dHoy - dInicio, total)
  const pct          = Math.max(0, Math.min((transcurrido / total) * 100, 100))
  const vencido      = dHoy > dFin && !completada

  return (
    <div className="w-full">
      <div className="relative h-4 bg-secondary-100 rounded-full overflow-hidden">
        <div
          className={"h-full rounded-full transition-all duration-500 " +
            (vencido ? 'bg-red-400' : 'bg-primary-400')}
          style={{ width: pct + "%" }}
        />
        <div
          className="absolute top-0 h-full w-0.5 bg-secondary-600"
          style={{ left: Math.min(pct, 98) + "%" }}
        />
      </div>
      <div className="flex justify-between text-xs text-secondary-400 mt-1">
        <span>{formatFecha(inicio)}</span>
        <span className={vencido ? 'text-red-500 font-medium' : ''}>
          {formatFecha(fin)}
          {vencido && ' Vencido'}
        </span>
      </div>
    </div>
  )
}

const Cronograma = () => {
  const [proyectos, setProyectos] = useState([])
  const [tareas, setTareas]       = useState([])
  const [cargando, setCargando]   = useState(true)
  const [proyectoSel, setProyectoSel] = useState('todos')
  const hoy = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    Promise.all([
      axiosInstance.get('/proyectos'),
      axiosInstance.get('/tareas'),
    ])
      .then(function(results) {
        setProyectos(results[0].data)
        setTareas(results[1].data)
      })
      .catch(function() { toast.error('Error al cargar cronograma') })
      .finally(function() { setCargando(false) })
  }, [])

  if (cargando) return <Spinner texto="Cargando cronograma..." />

  const proyectosFiltrados = proyectoSel === 'todos'
    ? proyectos
    : proyectos.filter(function(p) { return p.id === parseInt(proyectoSel) })

  const retrasados = proyectos.filter(function(p) {
    return p.fecha_fin_plan &&
      new Date(p.fecha_fin_plan) < new Date() &&
      p.estado !== 'completado'
  }).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Cronograma</h1>
          <p className="text-secondary-400 text-sm mt-1">
            Vista temporal de proyectos y tareas
          </p>
        </div>
        {retrasados > 0 && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
            <MdWarning className="text-red-500" size={20} />
            <span className="text-red-700 text-sm font-medium">
              {retrasados} proyecto(s) vencido(s)
            </span>
          </div>
        )}
      </div>

      <div className="card p-4">
        <select
          className="input-field max-w-sm"
          value={proyectoSel}
          onChange={function(e) { setProyectoSel(e.target.value) }}
        >
          <option value="todos">Todos los proyectos</option>
          {proyectos.map(function(p) {
            return <option key={p.id} value={p.id}>{p.titulo}</option>
          })}
        </select>
      </div>

      {proyectosFiltrados.length === 0 ? (
        <div className="card">
          <TablaVacia mensaje="No hay proyectos para mostrar" />
        </div>
      ) : (
        <div className="space-y-6">
          {proyectosFiltrados.map(function(p) {
            const tareasProyecto = tareas.filter(function(t) {
              return t.proyecto_id === p.id
            })
            const vencido = p.fecha_fin_plan &&
              new Date(p.fecha_fin_plan) < new Date() &&
              p.estado !== 'completado'

            return (
              <div key={p.id} className={"card border-l-4 " +
                (vencido ? 'border-l-red-400' : 'border-l-primary-400')}>

                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <MdCalendarToday
                      size={20}
                      className={vencido ? 'text-red-500' : 'text-primary-500'}
                    />
                    <div>
                      <h3 className="font-semibold text-secondary-800">{p.titulo}</h3>
                      <span className={colorEstadoProyecto(p.estado)}>
                        {textoEstado(p.estado)}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-secondary-400">
                    {tareasProyecto.length} tarea(s)
                  </span>
                </div>

                <div className="mb-4">
                  <p className="text-xs font-medium text-secondary-500 mb-2">
                    Duración del proyecto
                  </p>
                  <BarraCronograma
                    inicio={p.fecha_inicio}
                    fin={p.fecha_fin_plan}
                    hoy={hoy}
                    completada={p.estado === 'completado'}
                  />
                </div>

                {tareasProyecto.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-secondary-500 mb-3 border-t border-secondary-100 pt-3">
                      Tareas
                    </p>
                    <div className="space-y-3">
                      {tareasProyecto.map(function(t) {
                        const completada = t.estado === 'completado'
                        const tVencida   = t.fecha_limite &&
                          new Date(t.fecha_limite) < new Date() &&
                          !completada

                        return (
                          <div key={t.id} className="pl-4 border-l-2 border-secondary-200">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm text-secondary-700">
                                {t.titulo}
                              </span>
                              <div className="flex items-center gap-2">
                                {tVencida && (
                                  <MdWarning size={14} className="text-red-400" />
                                )}
                                {completada && (
                                  <span className="text-xs text-emerald-500 font-medium">
                                    Completada
                                  </span>
                                )}
                                <span className="text-xs text-secondary-400">
                                  {t.avance_pct || 0}%
                                </span>
                              </div>
                            </div>
                            {(t.fecha_inicio || t.fecha_limite) && (
                              <BarraCronograma
                                inicio={t.fecha_inicio || p.fecha_inicio}
                                fin={t.fecha_limite   || p.fecha_fin_plan}
                                hoy={hoy}
                                completada={completada}
                              />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Cronograma