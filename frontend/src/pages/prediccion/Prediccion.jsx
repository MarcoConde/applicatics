import React, { useState, useEffect, useRef } from 'react'
import axiosInstance from '../../api/axiosInstance'
import Spinner from '../../components/ui/Spinner'
import TablaVacia from '../../components/ui/TablaVacia'
import { colorRiesgo } from '../../utils/helpers'
import { MdPsychology, MdWarning, MdCheckCircle, MdInfo, MdUpload } from 'react-icons/md'
import { toast } from 'react-toastify'

const colorHex = (nivel) => {
  if (nivel === 'alto')  return '#ef4444'
  if (nivel === 'medio') return '#f59e0b'
  return '#10b981'
}

const NivelIcono = ({ nivel }) => {
  if (nivel === 'alto')  return <MdWarning     size={32} className="text-red-500" />
  if (nivel === 'medio') return <MdInfo        size={32} className="text-amber-500" />
  return                        <MdCheckCircle size={32} className="text-emerald-500" />
}

const MedidorRiesgo = ({ porcentaje, nivel }) => {
  const color   = colorHex(nivel)
  const bgColor = nivel === 'alto' ? '#fee2e2' : nivel === 'medio' ? '#fef3c7' : '#d1fae5'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 0' }}>
      <div style={{
        width: '160px', height: '160px', borderRadius: '50%',
        background: bgColor, border: '10px solid ' + color,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 4px 20px ' + color + '44',
      }}>
        <NivelIcono nivel={nivel} />
        <span style={{ fontSize: '32px', fontWeight: '800', color: color, lineHeight: '1.1', marginTop: '4px' }}>
          {porcentaje}%
        </span>
      </div>
      <div style={{ marginTop: '16px' }}>
        <span style={{
          background: color, color: 'white',
          padding: '4px 20px', borderRadius: '20px',
          fontSize: '14px', fontWeight: '600',
        }}>
          Riesgo {nivel}
        </span>
      </div>
      <div style={{ width: '200px', marginTop: '16px' }}>
        <div style={{ height: '10px', background: '#e5e7eb', borderRadius: '5px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: porcentaje + '%', background: color, borderRadius: '5px' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>
          <span>0%</span><span>50%</span><span>100%</span>
        </div>
      </div>
    </div>
  )
}

const Prediccion = () => {
  const [proyectos,    setProyectos]    = useState([])
  const [proyectoSel,  setProyectoSel]  = useState('')
  const [resultado,    setResultado]    = useState(null)
  const [historial,    setHistorial]    = useState([])
  const [cargando,     setCargando]     = useState(false)
  const [cargandoP,    setCargandoP]    = useState(true)
  const [subiendoCSV,  setSubiendoCSV]  = useState(false)
  const [estadoModelo, setEstadoModelo] = useState(null)
  const [resultadoCSV, setResultadoCSV] = useState(null)
  const archivoRef = useRef(null)

  useEffect(() => {
    axiosInstance.get('/proyectos')
      .then(r  => setProyectos(r.data))
      .catch(() => toast.error('Error al cargar proyectos'))
      .finally(() => setCargandoP(false))
  }, [])

  useEffect(() => {
    axiosInstance.get('/prediccion/estado-modelo')
      .then(r => setEstadoModelo(r.data))
      .catch(() => {})
  }, [resultadoCSV])

  const cargarHistorial = async (id) => {
    try {
      const res = await axiosInstance.get('/prediccion/' + id + '/historial')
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
    setResultado(null)
    try {
      const res = await axiosInstance.get('/prediccion/' + proyectoSel)
      setResultado(res.data)
      await cargarHistorial(proyectoSel)
      toast.success('Prediccion calculada correctamente')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al calcular prediccion')
    } finally {
      setCargando(false)
    }
  }

  const handleCargarCSV = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setSubiendoCSV(true)
    setResultadoCSV(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await axiosInstance.post(
        '/prediccion/cargar-csv',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      setResultadoCSV(res.data)
      toast.success('Modelo reentrenado con ' + res.data.n_muestras + ' proyectos reales')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al cargar CSV')
    } finally {
      setSubiendoCSV(false)
      if (archivoRef.current) archivoRef.current.value = ''
    }
  }

  if (cargandoP) return <Spinner texto="Cargando proyectos..." />

  return (
    <div className="space-y-6">

      {/* Cabecera */}
      <div>
        <h1 className="page-title">Prediccion de Riesgo — RL</h1>
        <p className="text-secondary-400 text-sm mt-1">
          Modelo de Regresion Logistica entrenado con datos reales de proyectos
        </p>
      </div>

      {/* Sección de carga de CSV */}
      <div className="card">
        <h3 className="section-title">Entrenamiento del modelo RL</h3>
        <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '12px' }}>
          Carga un archivo CSV con proyectos reales completados para entrenar
          el modelo de Regresion Logistica. El CSV debe contener las columnas:
          avance_pct, dias_transcurridos, dias_totales, tareas_total,
          tareas_completadas, tareas_retrasadas, incidencias_abiertas,
          avance_esperado, diferencia_avance, retraso.
        </p>

        {/* Estado del modelo */}
        {estadoModelo && (
          <div style={{
            padding: '10px 14px', borderRadius: '8px', marginBottom: '12px',
            background: estadoModelo.tiene_dataset_real ? '#f0fdf4' : '#fffbeb',
            border: '1px solid ' + (estadoModelo.tiene_dataset_real ? '#10b981' : '#f59e0b'),
          }}>
            <p style={{
              fontSize: '13px', fontWeight: '500',
              color: estadoModelo.tiene_dataset_real ? '#065f46' : '#92400e',
            }}>
              {estadoModelo.tiene_dataset_real
                ? 'Modelo entrenado con ' + estadoModelo.n_muestras + ' proyectos reales'
                : 'Sin dataset real cargado. Sube un CSV para entrenar el modelo.'}
            </p>
          </div>
        )}

        {/* Botón de carga */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            onClick={() => archivoRef.current?.click()}
            disabled={subiendoCSV}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              background: subiendoCSV ? '#94a3b8' : '#185FA5',
              color: 'white', border: 'none', borderRadius: '8px',
              padding: '10px 22px', cursor: subiendoCSV ? 'not-allowed' : 'pointer',
              fontSize: '14px', fontWeight: '500',
            }}
          >
            <MdUpload size={18} />
            {subiendoCSV ? 'Cargando...' : 'Seleccionar archivo'}
          </button>
          <span style={{ fontSize: '13px', color: '#94a3b8' }}>
            {subiendoCSV
              ? 'Procesando CSV y reentrenando modelo...'
              : 'Ningún archivo seleccionado'}
          </span>
          <input
            ref={archivoRef}
            type="file"
            accept=".csv"
            style={{ display: 'none' }}
            onChange={handleCargarCSV}
          />
        </div>

        {/* Resultado de la carga */}
        {resultadoCSV && (
          <div style={{
            marginTop: '16px', padding: '16px', borderRadius: '8px',
            background: '#f0fdf4', border: '1px solid #10b981',
          }}>
            <p style={{ color: '#065f46', fontSize: '14px', fontWeight: '600', marginBottom: '12px' }}>
              Modelo reentrenado con {resultadoCSV.n_muestras} proyectos reales
            </p>
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
              {Object.entries(resultadoCSV.metricas || {})
                .filter(function(entry) { return entry[0] !== 'n_muestras' })
                .map(function(entry) {
                  var k = entry[0]
                  var v = entry[1]
                  var label = k.toUpperCase()
                  var texto = typeof v === 'number'
                    ? ['mae', 'rmse'].includes(k)
                      ? v.toFixed(4)
                      : (v * 100).toFixed(1) + '%'
                    : v
                  return (
                    <div key={k} style={{ textAlign: 'center' }}>
                      <p style={{ fontSize: '11px', color: '#6b7280', textTransform: 'uppercase', marginBottom: '2px' }}>
                        {label}
                      </p>
                      <p style={{ fontSize: '20px', fontWeight: '700', color: '#065f46' }}>
                        {texto}
                      </p>
                    </div>
                  )
                })}
            </div>
          </div>
        )}
      </div>

      {/* Selector de proyecto */}
      <div className="card">
        <h3 className="section-title">Seleccionar proyecto</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            className="input-field flex-1"
            value={proyectoSel}
            onChange={function(e) {
              setProyectoSel(e.target.value)
              setResultado(null)
              if (e.target.value) cargarHistorial(e.target.value)
            }}
          >
            <option value="">Selecciona un proyecto...</option>
            {proyectos.map(function(p) {
              return <option key={p.id} value={p.id}>{p.titulo}</option>
            })}
          </select>
          <button
            onClick={handlePredecir}
            disabled={cargando || !proyectoSel || !estadoModelo?.modelo_entrenado}
            className="btn-primary flex items-center gap-2 px-6"
          >
            {cargando ? (
              <span className="flex items-center gap-2">
                <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                Calculando...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <MdPsychology size={20} />
                Predecir riesgo
              </span>
            )}
          </button>
        </div>
        {estadoModelo && !estadoModelo.modelo_entrenado && (
          <p style={{ fontSize: '12px', color: '#ef4444', marginTop: '8px' }}>
            Debes cargar un CSV primero para poder realizar predicciones.
          </p>
        )}
      </div>

      {/* Resultado */}
      {resultado !== null && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          <div className="card text-center">
            <h3 className="section-title">Resultado de la prediccion</h3>
            <p className="text-lg font-semibold text-secondary-700 mb-2">
              {resultado.proyecto_titulo}
            </p>
            <MedidorRiesgo porcentaje={resultado.porcentaje} nivel={resultado.nivel_riesgo} />
            <div style={{
              marginTop: '16px', padding: '12px', borderRadius: '8px', fontSize: '14px', textAlign: 'left',
              background: resultado.nivel_riesgo === 'alto' ? '#fef2f2' : resultado.nivel_riesgo === 'medio' ? '#fffbeb' : '#f0fdf4',
              border: '1px solid ' + colorHex(resultado.nivel_riesgo) + '44',
              color: resultado.nivel_riesgo === 'alto' ? '#b91c1c' : resultado.nivel_riesgo === 'medio' ? '#92400e' : '#166534',
            }}>
              {resultado.interpretacion}
            </div>
          </div>

          <div className="space-y-4">
            <div className="card">
              <h4 className="section-title">Variables analizadas</h4>
              <div>
                {[
                  ['Avance actual',         resultado.features.avance_pct + '%'],
                  ['Avance esperado',        resultado.features.avance_esperado + '%'],
                  ['Diferencia de avance',   resultado.features.diferencia_avance + '%'],
                  ['Dias transcurridos',     resultado.features.dias_transcurridos],
                  ['Dias totales',           resultado.features.dias_totales],
                  ['Total de tareas',        resultado.features.tareas_total],
                  ['Tareas completadas',     resultado.features.tareas_completadas],
                  ['Tareas retrasadas',      resultado.features.tareas_retrasadas],
                  ['Incidencias abiertas',   resultado.features.incidencias_abiertas],
                ].map(function(item) {
                  return (
                    <div key={item[0]} style={{
                      display: 'flex', justifyContent: 'space-between',
                      padding: '6px 0', borderBottom: '1px solid #f1f5f9',
                    }}>
                      <span style={{ fontSize: '14px', color: '#64748b' }}>{item[0]}</span>
                      <span style={{ fontSize: '14px', fontWeight: '500', color: '#1e293b' }}>{item[1]}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="card">
              <h4 className="section-title">Recomendaciones</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {resultado.recomendaciones.map(function(r, i) {
                  return (
                    <li key={i} style={{ display: 'flex', gap: '8px', fontSize: '14px', color: '#334155', padding: '4px 0' }}>
                      <span style={{ color: '#3b82f6', flexShrink: 0 }}>→</span>
                      {r}
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Historial */}
      {historial.length > 0 && (
        <div className="card">
          <h3 className="section-title">Historial de predicciones</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">Fecha</th>
                  <th className="table-header">Probabilidad</th>
                  <th className="table-header">Nivel riesgo</th>
                  <th className="table-header">Avance real</th>
                  <th className="table-header">Tareas retrasadas</th>
                </tr>
              </thead>
              <tbody>
                {historial.map(function(h) {
                  return (
                    <tr key={h.id} className="table-row-hover">
                      <td className="table-cell text-xs">
                        {new Date(h.calculado_en).toLocaleString('es-BO')}
                      </td>
                      <td className="table-cell font-medium">{h.porcentaje}%</td>
                      <td className="table-cell">
                        <span className={colorRiesgo(h.nivel_riesgo)}>{h.nivel_riesgo}</span>
                      </td>
                      <td className="table-cell">{h.features ? h.features.avance_pct : '-'}%</td>
                      <td className="table-cell">{h.features ? h.features.tareas_retrasadas : '-'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sin proyectos */}
      {resultado === null && proyectos.length === 0 && (
        <div className="card">
          <TablaVacia mensaje="No hay proyectos disponibles para predecir" />
        </div>
      )}

    </div>
  )
}

export default Prediccion