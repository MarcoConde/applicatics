import React, { useState, useEffect } from 'react'
import axiosInstance from '../../api/axiosInstance'
import { useAuth } from '../../context/AuthContext'
import Modal from '../../components/ui/Modal'
import BarraProgreso from '../../components/ui/BarraProgreso'
import ConfirmarEliminar from '../../components/ui/ConfirmarEliminar'
import TablaVacia from '../../components/ui/TablaVacia'
import Spinner from '../../components/ui/Spinner'
import {
  formatFecha, colorEstadoProyecto,
  textoEstado, diasRestantes,
} from '../../utils/helpers'
import {
  MdAdd, MdEdit, MdDelete, MdVisibility,
  MdFolder, MdPeople,
} from 'react-icons/md'
import { toast } from 'react-toastify'

const ESTADOS = [
  'planificacion', 'en_progreso',
  'pausado', 'completado', 'cancelado',
]

const FormProyecto = ({ inicial, onGuardar, onCancelar, usuarios }) => {
  const [form, setForm] = useState(inicial || {
    titulo: '', descripcion: '', fecha_inicio: '',
    fecha_fin_plan: '', estado: 'planificacion',
    presupuesto: '', desarrolladores_ids: [],
  })
  const [errores, setErrores] = useState({})
  const [cargando, setCargando] = useState(false)

  const validar = () => {
    const e = {}
    if (!form.titulo)        e.titulo        = 'El título es obligatorio'
    if (!form.fecha_inicio)  e.fecha_inicio  = 'La fecha de inicio es obligatoria'
    if (!form.fecha_fin_plan)e.fecha_fin_plan = 'La fecha fin es obligatoria'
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
        presupuesto: form.presupuesto ? parseFloat(form.presupuesto) : null,
        desarrolladores_ids: form.desarrolladores_ids || [],
      })
    } finally {
      setCargando(false)
    }
  }

  const toggleDesarrollador = (id) => {
    const ids = form.desarrolladores_ids || []
    setForm({
      ...form,
      desarrolladores_ids: ids.includes(id)
        ? ids.filter(i => i !== id)
        : [...ids, id],
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Título del proyecto *</label>
        <input
          className={`input-field ${errores.titulo ? 'border-red-400' : ''}`}
          value={form.titulo}
          onChange={e => setForm({ ...form, titulo: e.target.value })}
          placeholder="Nombre del proyecto"
        />
        {errores.titulo && <p className="text-red-500 text-xs mt-1">{errores.titulo}</p>}
      </div>

      <div>
        <label className="label">Descripción</label>
        <textarea
          className="input-field resize-none"
          rows={3}
          value={form.descripcion}
          onChange={e => setForm({ ...form, descripcion: e.target.value })}
          placeholder="Descripción del proyecto"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Fecha de inicio *</label>
          <input
            type="date"
            className={`input-field ${errores.fecha_inicio ? 'border-red-400' : ''}`}
            value={form.fecha_inicio}
            onChange={e => setForm({ ...form, fecha_inicio: e.target.value })}
          />
          {errores.fecha_inicio && <p className="text-red-500 text-xs mt-1">{errores.fecha_inicio}</p>}
        </div>
        <div>
          <label className="label">Fecha fin planificada *</label>
          <input
            type="date"
            className={`input-field ${errores.fecha_fin_plan ? 'border-red-400' : ''}`}
            value={form.fecha_fin_plan}
            onChange={e => setForm({ ...form, fecha_fin_plan: e.target.value })}
          />
          {errores.fecha_fin_plan && <p className="text-red-500 text-xs mt-1">{errores.fecha_fin_plan}</p>}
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
            {ESTADOS.map(s => (
              <option key={s} value={s}>{textoEstado(s)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Presupuesto (Bs.)</label>
          <input
            type="number"
            className="input-field"
            value={form.presupuesto}
            onChange={e => setForm({ ...form, presupuesto: e.target.value })}
            placeholder="0.00"
          />
        </div>
      </div>

      {usuarios.length > 0 && (
        <div>
          <label className="label">Asignar desarrolladores</label>
          <div className="border border-secondary-200 rounded-lg p-3
                          max-h-36 overflow-y-auto space-y-2">
            {usuarios
              .filter(u => u.rol === 'desarrollador')
              .map(u => (
                <label key={u.id} className="flex items-center gap-2
                                             cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={(form.desarrolladores_ids || []).includes(u.id)}
                    onChange={() => toggleDesarrollador(u.id)}
                    className="rounded"
                  />
                  <span>{u.nombre_completo}</span>
                  <span className="text-secondary-400 text-xs">({u.email})</span>
                </label>
              ))}
            {usuarios.filter(u => u.rol === 'desarrollador').length === 0 && (
              <p className="text-secondary-400 text-sm">
                No hay desarrolladores registrados
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex gap-3 justify-end pt-2">
        <button type="button" onClick={onCancelar} className="btn-secondary">
          Cancelar
        </button>
        <button type="submit" disabled={cargando} className="btn-primary">
          {cargando ? 'Guardando...' : 'Guardar proyecto'}
        </button>
      </div>
    </form>
  )
}

const Proyectos = () => {
  const { usuario } = useAuth()
  const [proyectos, setProyectos]   = useState([])
  const [usuarios, setUsuarios]     = useState([])
  const [cargando, setCargando]     = useState(true)
  const [modalCrear, setModalCrear] = useState(false)
  const [editando, setEditando]     = useState(null)
  const [eliminando, setEliminando] = useState(null)
  const [busqueda, setBusqueda]     = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')

  const cargar = async () => {
    setCargando(true)
    try {
      const [pRes, uRes] = await Promise.all([
        axiosInstance.get('/proyectos'),
        usuario.rol === 'admin'
          ? axiosInstance.get('/usuarios')
          : Promise.resolve({ data: [] }),
      ])
      setProyectos(pRes.data)
      setUsuarios(uRes.data)
    } catch {
      toast.error('Error al cargar proyectos')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [])

  const handleCrear = async (datos) => {
    try {
      await axiosInstance.post('/proyectos', datos)
      toast.success('Proyecto creado correctamente')
      setModalCrear(false)
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al crear proyecto')
    }
  }

  const handleEditar = async (datos) => {
    try {
      await axiosInstance.put(`/proyectos/${editando.id}`, datos)
      toast.success('Proyecto actualizado')
      setEditando(null)
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al actualizar')
    }
  }

  const handleEliminar = async () => {
    try {
      await axiosInstance.delete(`/proyectos/${eliminando.id}`)
      toast.success('Proyecto eliminado')
      setEliminando(null)
      cargar()
    } catch (err) {
      toast.error('Error al eliminar el proyecto')
    }
  }

  const proyectosFiltrados = proyectos.filter(p => {
    const coincideBusqueda = p.titulo.toLowerCase()
      .includes(busqueda.toLowerCase())
    const coincideEstado = filtroEstado ? p.estado === filtroEstado : true
    return coincideBusqueda && coincideEstado
  })

  const puedeCrear = ['admin', 'jefe'].includes(usuario?.rol)

  if (cargando) return <Spinner texto="Cargando proyectos..." />

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center
                      justify-between gap-4">
        <div>
          <h1 className="page-title">Proyectos</h1>
          <p className="text-secondary-400 text-sm mt-1">
            {proyectos.length} proyecto(s) registrado(s)
          </p>
        </div>
        {puedeCrear && (
          <button
            onClick={() => setModalCrear(true)}
            className="btn-primary flex items-center gap-2"
          >
            <MdAdd size={20} />
            Nuevo proyecto
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Buscar por nombre..."
          className="input-field flex-1"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />
        <select
          className="input-field sm:w-48"
          value={filtroEstado}
          onChange={e => setFiltroEstado(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {ESTADOS.map(s => (
            <option key={s} value={s}>{textoEstado(s)}</option>
          ))}
        </select>
      </div>

      {/* Tarjetas de proyectos */}
      {proyectosFiltrados.length === 0 ? (
        <div className="card">
          <TablaVacia mensaje="No se encontraron proyectos" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {proyectosFiltrados.map(p => {
            const dias = diasRestantes(p.fecha_fin_plan)
            return (
              <div key={p.id} className="card hover:shadow-md
                                         transition-shadow duration-200">
                {/* Cabecera tarjeta */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 bg-primary-100 rounded-lg
                                    flex items-center justify-center">
                      <MdFolder size={20} className="text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-secondary-800
                                     text-sm leading-tight">
                        {p.titulo}
                      </h3>
                      <span className={`${colorEstadoProyecto(p.estado)} mt-0.5`}>
                        {textoEstado(p.estado)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Descripción */}
                {p.descripcion && (
                  <p className="text-xs text-secondary-500 mb-3 line-clamp-2">
                    {p.descripcion}
                  </p>
                )}

                {/* Avance */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs
                                  text-secondary-500 mb-1">
                    <span>Avance</span>
                    <span>{p.avance || 0}%</span>
                  </div>
                  <BarraProgreso valor={p.avance || 0} mostrarTexto={false} />
                </div>

                {/* Fechas */}
                <div className="grid grid-cols-2 gap-2 text-xs
                                text-secondary-500 mb-4">
                  <div>
                    <p className="font-medium">Inicio</p>
                    <p>{formatFecha(p.fecha_inicio)}</p>
                  </div>
                  <div>
                    <p className="font-medium">Fin planificado</p>
                    <p className={dias !== null && dias < 0
                      ? 'text-red-500 font-medium' : ''}>
                      {formatFecha(p.fecha_fin_plan)}
                      {dias !== null && (
                        <span className="ml-1">
                          ({dias < 0
                            ? `${Math.abs(dias)}d vencido`
                            : `${dias}d restantes`})
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Acciones */}
                <div className="flex gap-2 pt-3 border-t border-secondary-100">
                  {puedeCrear && (
                    <>
                      <button
                        onClick={() => setEditando(p)}
                        className="flex-1 btn-secondary text-xs py-1.5
                                   flex items-center justify-center gap-1"
                      >
                        <MdEdit size={14} /> Editar
                      </button>
                      <button
                        onClick={() => setEliminando(p)}
                        className="btn-danger text-xs py-1.5 px-3
                                   flex items-center gap-1"
                      >
                        <MdDelete size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal crear */}
      <Modal
        abierto={modalCrear}
        onCerrar={() => setModalCrear(false)}
        titulo="Nuevo Proyecto"
        tamanio="lg"
      >
        <FormProyecto
          onGuardar={handleCrear}
          onCancelar={() => setModalCrear(false)}
          usuarios={usuarios}
        />
      </Modal>

      {/* Modal editar */}
      <Modal
        abierto={!!editando}
        onCerrar={() => setEditando(null)}
        titulo="Editar Proyecto"
        tamanio="lg"
      >
        {editando && (
          <FormProyecto
            inicial={{
              ...editando,
              fecha_inicio:   editando.fecha_inicio?.slice(0, 10) || '',
              fecha_fin_plan: editando.fecha_fin_plan?.slice(0, 10) || '',
            }}
            onGuardar={handleEditar}
            onCancelar={() => setEditando(null)}
            usuarios={usuarios}
          />
        )}
      </Modal>

      {/* Modal confirmar eliminar */}
      <ConfirmarEliminar
        abierto={!!eliminando}
        onCerrar={() => setEliminando(null)}
        onConfirmar={handleEliminar}
        titulo="Eliminar proyecto"
        mensaje={`¿Eliminar el proyecto "${eliminando?.titulo}"? Esta acción no se puede deshacer.`}
      />
    </div>
  )
}

export default Proyectos