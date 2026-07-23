import React, { useState, useEffect } from 'react'
import axiosInstance from '../../api/axiosInstance'
import { useAuth } from '../../context/AuthContext'
import Modal from '../../components/ui/Modal'
import BarraProgreso from '../../components/ui/BarraProgreso'
import ConfirmarEliminar from '../../components/ui/ConfirmarEliminar'
import TablaVacia from '../../components/ui/TablaVacia'
import Spinner from '../../components/ui/Spinner'
import { formatFecha, diasRestantes } from '../../utils/helpers'
import { MdAdd, MdEdit, MdDelete, MdUpload } from 'react-icons/md'
import { toast } from 'react-toastify'

const PRIORIDADES = ['baja', 'media', 'alta', 'critica']
const ESTADOS_TAREA = ['pendiente', 'en_progreso', 'en_revision',
                        'completado', 'cancelado']

const colorPrioridad = (p) => ({
  baja:    'badge-success',
  media:   'badge-info',
  alta:    'badge-warning',
  critica: 'badge-danger',
}[p] || 'badge-gray')

const FormTarea = ({ inicial, onGuardar, onCancelar, proyectos, usuarios }) => {
  const [form, setForm] = useState(inicial || {
    titulo: '', descripcion: '', proyecto_id: '',
    asignado_a_id: '', avance_pct: 0, estado: 'pendiente',
    prioridad: 'media', fecha_inicio: '', fecha_limite: '',
  })
  const [errores, setErrores] = useState({})
  const [cargando, setCargando] = useState(false)

  const validar = () => {
    const e = {}
    if (!form.titulo)      e.titulo      = 'El título es obligatorio'
    if (!form.proyecto_id) e.proyecto_id = 'Selecciona un proyecto'
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validar()) return
    setCargando(true)
    try {
      await onGuardar({
        ...form,
        proyecto_id:   parseInt(form.proyecto_id),
        asignado_a_id: form.asignado_a_id
          ? parseInt(form.asignado_a_id) : null,
        avance_pct: parseInt(form.avance_pct),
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
          placeholder="Nombre de la tarea"
        />
        {errores.titulo && <p className="text-red-500 text-xs mt-1">{errores.titulo}</p>}
      </div>

      <div>
        <label className="label">Descripción</label>
        <textarea
          className="input-field resize-none"
          rows={2}
          value={form.descripcion}
          onChange={e => setForm({ ...form, descripcion: e.target.value })}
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
          {errores.proyecto_id && <p className="text-red-500 text-xs mt-1">{errores.proyecto_id}</p>}
        </div>
        <div>
          <label className="label">Asignado a</label>
          <select
            className="input-field"
            value={form.asignado_a_id}
            onChange={e => setForm({ ...form, asignado_a_id: e.target.value })}
          >
            <option value="">Sin asignar</option>
            {usuarios.map(u => (
              <option key={u.id} value={u.id}>{u.nombre_completo}</option>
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
            {ESTADOS_TAREA.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Prioridad</label>
          <select
            className="input-field"
            value={form.prioridad}
            onChange={e => setForm({ ...form, prioridad: e.target.value })}
          >
            {PRIORIDADES.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label">Avance: {form.avance_pct}%</label>
        <input
          type="range"
          min="0" max="100" step="5"
          value={form.avance_pct}
          onChange={e => setForm({ ...form, avance_pct: e.target.value })}
          className="w-full accent-primary-600"
        />
        <div className="flex justify-between text-xs text-secondary-400">
          <span>0%</span><span>50%</span><span>100%</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Fecha inicio</label>
          <input
            type="date"
            className="input-field"
            value={form.fecha_inicio}
            onChange={e => setForm({ ...form, fecha_inicio: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Fecha límite</label>
          <input
            type="date"
            className="input-field"
            value={form.fecha_limite}
            onChange={e => setForm({ ...form, fecha_limite: e.target.value })}
          />
        </div>
      </div>

      <div className="flex gap-3 justify-end pt-2">
        <button type="button" onClick={onCancelar} className="btn-secondary">
          Cancelar
        </button>
        <button type="submit" disabled={cargando} className="btn-primary">
          {cargando ? 'Guardando...' : 'Guardar tarea'}
        </button>
      </div>
    </form>
  )
}

const Tareas = () => {
  const { usuario }             = useAuth()
  const [tareas, setTareas]     = useState([])
  const [proyectos, setProyectos] = useState([])
  const [usuarios, setUsuarios]  = useState([])
  const [cargando, setCargando]  = useState(true)
  const [modalCrear, setModalCrear] = useState(false)
  const [editando, setEditando]  = useState(null)
  const [eliminando, setEliminando] = useState(null)
  const [busqueda, setBusqueda]  = useState('')
  const [filtroProyecto, setFiltroProyecto] = useState('')

  const cargar = async () => {
    setCargando(true)
    try {
      const [tRes, pRes] = await Promise.all([
        axiosInstance.get('/tareas'),
        axiosInstance.get('/proyectos'),
      ])
      setTareas(tRes.data)
      setProyectos(pRes.data)
      if (usuario.rol === 'admin') {
        const uRes = await axiosInstance.get('/usuarios')
        setUsuarios(uRes.data)
      }
    } catch {
      toast.error('Error al cargar tareas')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [])

  const handleCrear = async (datos) => {
    try {
      await axiosInstance.post('/tareas', datos)
      toast.success('Tarea creada correctamente')
      setModalCrear(false)
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al crear tarea')
    }
  }

  const handleEditar = async (datos) => {
    try {
      await axiosInstance.put(`/tareas/${editando.id}`, datos)
      toast.success('Tarea actualizada')
      setEditando(null)
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al actualizar')
    }
  }

  const handleEliminar = async () => {
    try {
      await axiosInstance.delete(`/tareas/${eliminando.id}`)
      toast.success('Tarea eliminada')
      setEliminando(null)
      cargar()
    } catch {
      toast.error('Error al eliminar la tarea')
    }
  }

  const tareasFiltradas = tareas.filter(t => {
    const coincide = t.titulo.toLowerCase().includes(busqueda.toLowerCase())
    const coincideP = filtroProyecto
      ? t.proyecto_id === parseInt(filtroProyecto) : true
    return coincide && coincideP
  })

  const puedeCrear = ['admin', 'jefe'].includes(usuario?.rol)

  if (cargando) return <Spinner texto="Cargando tareas..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center
                      justify-between gap-4">
        <div>
          <h1 className="page-title">Tareas</h1>
          <p className="text-secondary-400 text-sm mt-1">
            {tareas.length} tarea(s) en total
          </p>
        </div>
        {puedeCrear && (
          <button
            onClick={() => setModalCrear(true)}
            className="btn-primary flex items-center gap-2"
          >
            <MdAdd size={20} /> Nueva tarea
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Buscar tarea..."
          className="input-field flex-1"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />
        <select
          className="input-field sm:w-56"
          value={filtroProyecto}
          onChange={e => setFiltroProyecto(e.target.value)}
        >
          <option value="">Todos los proyectos</option>
          {proyectos.map(p => (
            <option key={p.id} value={p.id}>{p.titulo}</option>
          ))}
        </select>
      </div>

      {/* Tabla */}
      <div className="card p-0 overflow-hidden">
        {tareasFiltradas.length === 0 ? (
          <TablaVacia mensaje="No se encontraron tareas" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Tarea','Proyecto','Prioridad','Avance',
                    'Fecha límite','Estado','Acciones'].map(h => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tareasFiltradas.map(t => {
                  const dias = diasRestantes(t.fecha_limite)
                  const proyecto = proyectos.find(p => p.id === t.proyecto_id)
                  return (
                    <tr key={t.id} className="table-row-hover">
                      <td className="table-cell">
                        <p className="font-medium text-secondary-800">
                          {t.titulo}
                        </p>
                        {t.descripcion && (
                          <p className="text-xs text-secondary-400 truncate
                                        max-w-xs">
                            {t.descripcion}
                          </p>
                        )}
                      </td>
                      <td className="table-cell text-xs">
                        {proyecto?.titulo || '—'}
                      </td>
                      <td className="table-cell">
                        <span className={colorPrioridad(t.prioridad)}>
                          {t.prioridad}
                        </span>
                      </td>
                      <td className="table-cell w-32">
                        <BarraProgreso valor={t.avance_pct || 0} />
                      </td>
                      <td className="table-cell text-xs">
                        {t.fecha_limite ? (
                          <span className={
                            dias !== null && dias < 0 && t.estado !== 'completado'
                              ? 'text-red-500 font-medium' : ''
                          }>
                            {formatFecha(t.fecha_limite)}
                            {dias !== null && dias < 0 && t.estado !== 'completado' && (
                              <span className="block">
                                {Math.abs(dias)}d vencido
                              </span>
                            )}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="table-cell">
                        <span className="badge-info capitalize">
                          {t.estado?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex gap-1">
                          <button
                            onClick={() => setEditando(t)}
                            className="p-1.5 rounded hover:bg-secondary-100
                                       text-secondary-500 transition-colors"
                          >
                            <MdEdit size={16} />
                          </button>
                          {puedeCrear && (
                            <button
                              onClick={() => setEliminando(t)}
                              className="p-1.5 rounded hover:bg-red-50
                                         text-red-500 transition-colors"
                            >
                              <MdDelete size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        abierto={modalCrear}
        onCerrar={() => setModalCrear(false)}
        titulo="Nueva Tarea"
        tamanio="lg"
      >
        <FormTarea
          onGuardar={handleCrear}
          onCancelar={() => setModalCrear(false)}
          proyectos={proyectos}
          usuarios={usuarios}
        />
      </Modal>

      <Modal
        abierto={!!editando}
        onCerrar={() => setEditando(null)}
        titulo="Editar Tarea"
        tamanio="lg"
      >
        {editando && (
          <FormTarea
            inicial={{
              ...editando,
              fecha_inicio:  editando.fecha_inicio?.slice(0, 10) || '',
              fecha_limite:  editando.fecha_limite?.slice(0, 10) || '',
              proyecto_id:   String(editando.proyecto_id),
              asignado_a_id: editando.asignado_a_id
                ? String(editando.asignado_a_id) : '',
            }}
            onGuardar={handleEditar}
            onCancelar={() => setEditando(null)}
            proyectos={proyectos}
            usuarios={usuarios}
          />
        )}
      </Modal>

      <ConfirmarEliminar
        abierto={!!eliminando}
        onCerrar={() => setEliminando(null)}
        onConfirmar={handleEliminar}
        titulo="Eliminar tarea"
        mensaje={`¿Eliminar la tarea "${eliminando?.titulo}"?`}
      />
    </div>
  )
}

export default Tareas