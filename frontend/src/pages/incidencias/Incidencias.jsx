import React, { useState, useEffect } from 'react'
import axiosInstance from '../../api/axiosInstance'
import { useAuth } from '../../context/AuthContext'
import Modal from '../../components/ui/Modal'
import ConfirmarEliminar from '../../components/ui/ConfirmarEliminar'
import TablaVacia from '../../components/ui/TablaVacia'
import Spinner from '../../components/ui/Spinner'
import { formatFechaRelativa, colorSeveridad } from '../../utils/helpers'
import { MdAdd, MdEdit, MdBugReport } from 'react-icons/md'
import { toast } from 'react-toastify'

const SEVERIDADES = ['baja', 'media', 'alta', 'critica']
const ESTADOS_INC = ['abierta', 'en_proceso', 'resuelta', 'cerrada']

const colorEstadoInc = (e) => ({
  abierta:    'badge-danger',
  en_proceso: 'badge-warning',
  resuelta:   'badge-success',
  cerrada:    'badge-gray',
}[e] || 'badge-gray')

const FormIncidencia = ({ inicial, onGuardar, onCancelar, proyectos }) => {
  const [form, setForm] = useState(inicial || {
    titulo: '', descripcion: '', proyecto_id: '',
    severidad: 'media', estado: 'abierta', resolucion: '',
  })
  const [errores, setErrores]   = useState({})
  const [cargando, setCargando] = useState(false)

  const validar = () => {
    const e = {}
    if (!form.titulo)      e.titulo      = 'El título es obligatorio'
    if (!form.proyecto_id) e.proyecto_id = 'Selecciona un proyecto'
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    if (!validar()) return
    setCargando(true)
    try {
      await onGuardar({
        ...form,
        proyecto_id: parseInt(form.proyecto_id),
      })
    } finally {
      setCargando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Título *</label>
        <input
          className={`input-field ${errores.titulo ? 'border-red-400' : ''}`}
          value={form.titulo}
          onChange={e => setForm({ ...form, titulo: e.target.value })}
          placeholder="Descripción breve del problema"
        />
        {errores.titulo && (
          <p className="text-red-500 text-xs mt-1">{errores.titulo}</p>
        )}
      </div>

      <div>
        <label className="label">Descripción detallada</label>
        <textarea
          className="input-field resize-none"
          rows={3}
          value={form.descripcion}
          onChange={e => setForm({ ...form, descripcion: e.target.value })}
          placeholder="Describe el problema con detalle"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Proyecto *</label>
          <select
            className={`input-field ${errores.proyecto_id ? 'border-red-400' : ''}`}
            value={form.proyecto_id}
            onChange={e => setForm({ ...form, proyecto_id: e.target.value })}
          >
            <option value="">Seleccionar proyecto</option>
            {proyectos.map(p => (
              <option key={p.id} value={p.id}>{p.titulo}</option>
            ))}
          </select>
          {errores.proyecto_id && (
            <p className="text-red-500 text-xs mt-1">{errores.proyecto_id}</p>
          )}
        </div>
        <div>
          <label className="label">Severidad</label>
          <select
            className="input-field"
            value={form.severidad}
            onChange={e => setForm({ ...form, severidad: e.target.value })}
          >
            {SEVERIDADES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Estado</label>
          <select
            className="input-field"
            value={form.estado}
            onChange={e => setForm({ ...form, estado: e.target.value })}
          >
            {ESTADOS_INC.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {(form.estado === 'resuelta' || form.estado === 'cerrada') && (
        <div>
          <label className="label">Resolución aplicada</label>
          <textarea
            className="input-field resize-none"
            rows={2}
            value={form.resolucion}
            onChange={e => setForm({ ...form, resolucion: e.target.value })}
            placeholder="Describe cómo se resolvió el problema"
          />
        </div>
      )}

      <div className="flex gap-3 justify-end pt-2">
        <button type="button" onClick={onCancelar} className="btn-secondary">
          Cancelar
        </button>
        <button type="submit" disabled={cargando} className="btn-primary">
          {cargando ? 'Guardando...' : 'Guardar incidencia'}
        </button>
      </div>
    </form>
  )
}

const Incidencias = () => {
  const { usuario }               = useAuth()
  const [incidencias, setInc]     = useState([])
  const [proyectos, setProyectos] = useState([])
  const [cargando, setCargando]   = useState(true)
  const [modalCrear, setModalCrear] = useState(false)
  const [editando, setEditando]   = useState(null)
  const [busqueda, setBusqueda]   = useState('')
  const [filtroSev, setFiltroSev] = useState('')
  const [filtroEst, setFiltroEst] = useState('')

  const cargar = async () => {
    setCargando(true)
    try {
      const [iRes, pRes] = await Promise.all([
        axiosInstance.get('/incidencias'),
        axiosInstance.get('/proyectos'),
      ])
      setInc(iRes.data)
      setProyectos(pRes.data)
    } catch {
      toast.error('Error al cargar incidencias')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [])

  const handleCrear = async (datos) => {
    try {
      await axiosInstance.post('/incidencias', datos)
      toast.success('Incidencia registrada')
      setModalCrear(false)
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al registrar')
    }
  }

  const handleEditar = async (datos) => {
    try {
      await axiosInstance.put(`/incidencias/${editando.id}`, datos)
      toast.success('Incidencia actualizada')
      setEditando(null)
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al actualizar')
    }
  }

  const filtradas = incidencias.filter(i => {
    const b = i.titulo.toLowerCase().includes(busqueda.toLowerCase())
    const s = filtroSev ? i.severidad === filtroSev : true
    const e = filtroEst ? i.estado    === filtroEst : true
    return b && s && e
  })

  if (cargando) return <Spinner texto="Cargando incidencias..." />

  const abiertas  = incidencias.filter(i => i.estado === 'abierta').length
  const criticas  = incidencias.filter(i => i.severidad === 'critica').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center
                      justify-between gap-4">
        <div>
          <h1 className="page-title">Incidencias</h1>
          <div className="flex gap-3 mt-1">
            <span className="badge-danger">{abiertas} abiertas</span>
            {criticas > 0 && (
              <span className="badge-danger">{criticas} críticas</span>
            )}
          </div>
        </div>
        <button
          onClick={() => setModalCrear(true)}
          className="btn-primary flex items-center gap-2"
        >
          <MdAdd size={20} /> Registrar incidencia
        </button>
      </div>

      {/* Filtros */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Buscar incidencia..."
          className="input-field flex-1"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />
        <select
          className="input-field sm:w-40"
          value={filtroSev}
          onChange={e => setFiltroSev(e.target.value)}
        >
          <option value="">Severidad</option>
          {SEVERIDADES.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="input-field sm:w-40"
          value={filtroEst}
          onChange={e => setFiltroEst(e.target.value)}
        >
          <option value="">Estado</option>
          {ESTADOS_INC.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      {/* Tarjetas de incidencias */}
      {filtradas.length === 0 ? (
        <div className="card">
          <TablaVacia mensaje="No hay incidencias registradas" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtradas.map(inc => {
            const proyecto = proyectos.find(p => p.id === inc.proyecto_id)
            return (
              <div key={inc.id} className="card hover:shadow-md
                                           transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <MdBugReport
                      size={20}
                      className={
                        inc.severidad === 'critica' || inc.severidad === 'alta'
                          ? 'text-red-500' : 'text-amber-500'
                      }
                    />
                    <h3 className="font-semibold text-secondary-800 text-sm">
                      {inc.titulo}
                    </h3>
                  </div>
                  <button
                    onClick={() => setEditando(inc)}
                    className="p-1 rounded hover:bg-secondary-100
                               text-secondary-400 transition-colors"
                  >
                    <MdEdit size={16} />
                  </button>
                </div>

                {inc.descripcion && (
                  <p className="text-xs text-secondary-500 mb-3 line-clamp-2">
                    {inc.descripcion}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mb-3">
                  <span className={colorSeveridad(inc.severidad)}>
                    {inc.severidad}
                  </span>
                  <span className={colorEstadoInc(inc.estado)}>
                    {inc.estado.replace('_', ' ')}
                  </span>
                </div>

                <div className="text-xs text-secondary-400 flex
                                justify-between items-center">
                  <span>{proyecto?.titulo || '—'}</span>
                  <span>{formatFechaRelativa(inc.creado_en)}</span>
                </div>

                {inc.resolucion && (
                  <div className="mt-3 p-2 bg-emerald-50 border
                                  border-emerald-200 rounded text-xs
                                  text-emerald-700">
                    <span className="font-medium">Resolución: </span>
                    {inc.resolucion}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Modal
        abierto={modalCrear}
        onCerrar={() => setModalCrear(false)}
        titulo="Registrar Incidencia"
        tamanio="md"
      >
        <FormIncidencia
          onGuardar={handleCrear}
          onCancelar={() => setModalCrear(false)}
          proyectos={proyectos}
        />
      </Modal>

      <Modal
        abierto={!!editando}
        onCerrar={() => setEditando(null)}
        titulo="Editar Incidencia"
        tamanio="md"
      >
        {editando && (
          <FormIncidencia
            inicial={{
              ...editando,
              proyecto_id: String(editando.proyecto_id),
            }}
            onGuardar={handleEditar}
            onCancelar={() => setEditando(null)}
            proyectos={proyectos}
          />
        )}
      </Modal>
    </div>
  )
}

export default Incidencias