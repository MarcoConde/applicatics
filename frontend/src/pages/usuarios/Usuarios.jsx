import React, { useState, useEffect } from 'react'
import axiosInstance from '../../api/axiosInstance'
import Modal from '../../components/ui/Modal'
import ConfirmarEliminar from '../../components/ui/ConfirmarEliminar'
import TablaVacia from '../../components/ui/TablaVacia'
import Spinner from '../../components/ui/Spinner'
import Avatar from '../../components/ui/Avatar'
import { formatFecha, textoRol } from '../../utils/helpers'
import { MdAdd, MdEdit, MdDelete } from 'react-icons/md'
import { toast } from 'react-toastify'

const ROLES = ['admin', 'jefe', 'desarrollador', 'analista', 'invitado']

const colorRol = (rol) => ({
  admin:         'badge-danger',
  jefe:          'badge-warning',
  desarrollador: 'badge-info',
  analista:      'badge-success',
  invitado:      'badge-gray',
}[rol] || 'badge-gray')

const FormUsuario = ({ inicial, onGuardar, onCancelar }) => {
  const [form, setForm] = useState(inicial || {
    nombre_completo: '',
    email:           '',
    password:        '',
    rol:             'desarrollador',
    telefono:        '',
    direccion:       '',
    estado_civil:    '',
    genero:          '',
  })
  const [errores, setErrores]   = useState({})
  const [cargando, setCargando] = useState(false)
  const esEdicion = !!inicial

  const validar = () => {
    const e = {}
    if (!form.nombre_completo)
      e.nombre_completo = 'El nombre es obligatorio'
    if (!form.email)
      e.email = 'El correo es obligatorio'
    else if (!/\S+@\S+\.\S+/.test(form.email))
      e.email = 'Correo inválido'
    if (!esEdicion && !form.password)
      e.password = 'La contraseña temporal es obligatoria'
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validar()) return
    setCargando(true)
    try {
      await onGuardar(form)
    } finally {
      setCargando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">

        {/* Nombre completo */}
        <div className="col-span-2">
          <label className="label">Nombre completo *</label>
          <input
            className={`input-field
              ${errores.nombre_completo ? 'border-red-400' : ''}`}
            value={form.nombre_completo}
            onChange={e => setForm({ ...form, nombre_completo: e.target.value })}
            placeholder="Nombre y apellido"
          />
          {errores.nombre_completo && (
            <p className="text-red-500 text-xs mt-1">
              {errores.nombre_completo}
            </p>
          )}
        </div>

        {/* Email */}
        <div>
          <label className="label">Correo electrónico *</label>
          <input
            type="email"
            className={`input-field ${errores.email ? 'border-red-400' : ''}`}
            value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            placeholder="correo@ejemplo.com"
            disabled={esEdicion}
          />
          {errores.email && (
            <p className="text-red-500 text-xs mt-1">{errores.email}</p>
          )}
        </div>

        {/* Rol */}
        <div>
          <label className="label">Rol *</label>
          <select
            className="input-field"
            value={form.rol}
            onChange={e => setForm({ ...form, rol: e.target.value })}
          >
            {ROLES.map(r => (
              <option key={r} value={r}>{textoRol(r)}</option>
            ))}
          </select>
        </div>

        {/* Contraseña temporal solo en creación */}
        {!esEdicion && (
          <div className="col-span-2">
            <label className="label">Contraseña temporal *</label>
            <input
              type="text"
              className={`input-field
                ${errores.password ? 'border-red-400' : ''}`}
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder="El usuario la cambiará en su primer login"
            />
            {errores.password && (
              <p className="text-red-500 text-xs mt-1">{errores.password}</p>
            )}
            <p className="text-xs text-secondary-400 mt-1">
              El usuario debe cambiarla en su primer inicio de sesión
            </p>
          </div>
        )}

        {/* Teléfono */}
        <div>
          <label className="label">Teléfono</label>
          <input
            className="input-field"
            value={form.telefono}
            onChange={e => setForm({ ...form, telefono: e.target.value })}
            placeholder="+591 7..."
          />
        </div>

        {/* Género */}
        <div>
          <label className="label">Género</label>
          <select
            className="input-field"
            value={form.genero}
            onChange={e => setForm({ ...form, genero: e.target.value })}
          >
            <option value="">Seleccionar</option>
            <option value="masculino">Masculino</option>
            <option value="femenino">Femenino</option>
            <option value="otro">Otro</option>
            <option value="prefiero_no_decir">Prefiero no decir</option>
          </select>
        </div>

        {/* Estado civil */}
        <div>
          <label className="label">Estado civil</label>
          <select
            className="input-field"
            value={form.estado_civil}
            onChange={e => setForm({ ...form, estado_civil: e.target.value })}
          >
            <option value="">Seleccionar</option>
            <option value="soltero">Soltero/a</option>
            <option value="casado">Casado/a</option>
            <option value="divorciado">Divorciado/a</option>
            <option value="viudo">Viudo/a</option>
          </select>
        </div>

        {/* Dirección */}
        <div>
          <label className="label">Dirección</label>
          <input
            className="input-field"
            value={form.direccion}
            onChange={e => setForm({ ...form, direccion: e.target.value })}
            placeholder="La Paz, Bolivia"
          />
        </div>

      </div>

      {/* Botones */}
      <div className="flex gap-3 justify-end pt-2">
        <button
          type="button"
          onClick={onCancelar}
          className="btn-secondary"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={cargando}
          className="btn-primary"
        >
          {cargando
            ? 'Guardando...'
            : esEdicion ? 'Actualizar usuario' : 'Crear usuario'
          }
        </button>
      </div>
    </form>
  )
}

const Usuarios = () => {
  const [usuarios, setUsuarios]       = useState([])
  const [cargando, setCargando]       = useState(true)
  const [modalCrear, setModalCrear]   = useState(false)
  const [editando, setEditando]       = useState(null)
  const [eliminando, setEliminando]   = useState(null)
  const [busqueda, setBusqueda]       = useState('')
  const [filtroRol, setFiltroRol]     = useState('')

  const cargar = async () => {
    setCargando(true)
    try {
      const res = await axiosInstance.get('/usuarios')
      setUsuarios(res.data)
    } catch {
      toast.error('Error al cargar usuarios')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [])

  const handleCrear = async (datos) => {
    try {
      await axiosInstance.post('/usuarios', datos)
      toast.success('Usuario creado. Se le asignó contraseña temporal.')
      setModalCrear(false)
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al crear usuario')
    }
  }

  const handleEditar = async (datos) => {
    try {
      await axiosInstance.put(`/usuarios/${editando.id}`, datos)
      toast.success('Usuario actualizado correctamente')
      setEditando(null)
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al actualizar')
    }
  }

  const handleEliminar = async () => {
    try {
      await axiosInstance.delete(`/usuarios/${eliminando.id}`)
      toast.success('Usuario desactivado correctamente')
      setEliminando(null)
      cargar()
    } catch {
      toast.error('Error al eliminar usuario')
    }
  }

  const usuariosFiltrados = usuarios.filter(u => {
    const coincide =
      u.nombre_completo.toLowerCase().includes(busqueda.toLowerCase()) ||
      u.email.toLowerCase().includes(busqueda.toLowerCase())
    const coincideRol = filtroRol ? u.rol === filtroRol : true
    return coincide && coincideRol
  })

  if (cargando) return <Spinner texto="Cargando usuarios..." />

  return (
    <div className="space-y-6">

      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center
                      justify-between gap-4">
        <div>
          <h1 className="page-title">Gestión de Usuarios</h1>
          <p className="text-secondary-400 text-sm mt-1">
            {usuarios.length} usuario(s) registrado(s)
          </p>
        </div>
        <button
          onClick={() => setModalCrear(true)}
          className="btn-primary flex items-center gap-2"
        >
          <MdAdd size={20} />
          Nuevo usuario
        </button>
      </div>

      {/* Filtros */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Buscar por nombre o correo..."
          className="input-field flex-1"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />
        <select
          className="input-field sm:w-48"
          value={filtroRol}
          onChange={e => setFiltroRol(e.target.value)}
        >
          <option value="">Todos los roles</option>
          {ROLES.map(r => (
            <option key={r} value={r}>{textoRol(r)}</option>
          ))}
        </select>
      </div>

      {/* Tabla */}
      <div className="card p-0 overflow-hidden">
        {usuariosFiltrados.length === 0 ? (
          <TablaVacia mensaje="No se encontraron usuarios" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Usuario', 'Rol', 'Teléfono', 'Estado civil',
                    'Género', 'Registro', 'Estado', 'Acciones'].map(h => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map(u => (
                  <tr key={u.id} className="table-row-hover">

                    {/* Usuario — avatar + nombre + email + dirección */}
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <Avatar
                          nombre={u.nombre_completo}
                          fotoUrl={u.foto_url}
                          tamanio="sm"
                        />
                        <div>
                          <p className="font-medium text-secondary-800 text-sm">
                            {u.nombre_completo}
                          </p>
                          <p className="text-xs text-secondary-400">
                            {u.email}
                          </p>
                          {u.direccion && (
                            <p className="text-xs text-secondary-400">
                              {u.direccion}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Rol */}
                    <td className="table-cell">
                      <span className={colorRol(u.rol)}>
                        {textoRol(u.rol)}
                      </span>
                    </td>

                    {/* Teléfono */}
                    <td className="table-cell text-sm text-secondary-600">
                      {u.telefono || '—'}
                    </td>

                    {/* Estado civil */}
                    <td className="table-cell text-sm text-secondary-600 capitalize">
                      {u.estado_civil || '—'}
                    </td>

                    {/* Género */}
                    <td className="table-cell text-sm text-secondary-600 capitalize">
                      {u.genero || '—'}
                    </td>

                    {/* Fecha de registro */}
                    <td className="table-cell text-xs text-secondary-500">
                      {formatFecha(u.creado_en)}
                    </td>

                    {/* Estado de la cuenta */}
                    <td className="table-cell">
                      {u.primer_login
                        ? <span className="badge-warning">
                            Pendiente login
                          </span>
                        : <span className="badge-success">
                            Activo
                          </span>
                      }
                    </td>

                    {/* Acciones */}
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <button
                          onClick={() => setEditando(u)}
                          className="p-1.5 rounded hover:bg-secondary-100
                                     text-secondary-500 transition-colors"
                          title="Editar usuario"
                        >
                          <MdEdit size={16} />
                        </button>
                        <button
                          onClick={() => setEliminando(u)}
                          className="p-1.5 rounded hover:bg-red-50
                                     text-red-500 transition-colors"
                          title="Desactivar usuario"
                        >
                          <MdDelete size={16} />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal crear usuario */}
      <Modal
        abierto={modalCrear}
        onCerrar={() => setModalCrear(false)}
        titulo="Nuevo Usuario"
        tamanio="lg"
      >
        <FormUsuario
          onGuardar={handleCrear}
          onCancelar={() => setModalCrear(false)}
        />
      </Modal>

      {/* Modal editar usuario */}
      <Modal
        abierto={!!editando}
        onCerrar={() => setEditando(null)}
        titulo="Editar Usuario"
        tamanio="lg"
      >
        {editando && (
          <FormUsuario
            inicial={editando}
            onGuardar={handleEditar}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Modal>

      {/* Modal confirmar eliminación */}
      <ConfirmarEliminar
        abierto={!!eliminando}
        onCerrar={() => setEliminando(null)}
        onConfirmar={handleEliminar}
        titulo="Desactivar usuario"
        mensaje={`¿Desactivar la cuenta de "${eliminando?.nombre_completo}"? El usuario no podrá iniciar sesión.`}
      />

    </div>
  )
}

export default Usuarios