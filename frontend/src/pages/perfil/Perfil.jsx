import React, { useState, useRef } from 'react'
import axiosInstance from '../../api/axiosInstance'
import { useAuth } from '../../context/AuthContext'
import { iniciales, textoRol, formatFecha } from '../../utils/helpers'
import { MdEdit, MdSave, MdCamera, MdLock } from 'react-icons/md'
import { toast } from 'react-toastify'

const Perfil = () => {
  const { usuario, actualizarUsuario } = useAuth()
  const [editando, setEditando]         = useState(false)
  const [cargando, setCargando]         = useState(false)
  const [cambioPass, setCambioPass]     = useState(false)
  const fileRef = useRef()

  const [form, setForm] = useState({
    nombre_completo: usuario?.nombre_completo || '',
    telefono:        usuario?.telefono        || '',
    direccion:       usuario?.direccion       || '',
    estado_civil:    usuario?.estado_civil    || '',
    genero:          usuario?.genero          || '',
  })

  const [passForm, setPassForm] = useState({
    password_actual: '', password_nuevo: '', confirmar: '',
  })
  const [erroresPass, setErroresPass] = useState({})

  const handleGuardar = async () => {
    setCargando(true)
    try {
      const res = await axiosInstance.put('/usuarios/me/perfil', form)
      actualizarUsuario(res.data)
      toast.success('Perfil actualizado correctamente')
      setEditando(false)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al actualizar perfil')
    } finally {
      setCargando(false)
    }
  }

  const handleFoto = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    try {
      const res = await axiosInstance.post('/usuarios/me/foto', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      actualizarUsuario({ foto_url: res.data.foto_url })
      toast.success('Foto actualizada')
    } catch {
      toast.error('Error al subir la foto')
    }
  }

  const validarPass = () => {
    const e = {}
    if (!passForm.password_actual) e.password_actual = 'Requerida'
    if (!passForm.password_nuevo)  e.password_nuevo  = 'Requerida'
    else if (passForm.password_nuevo.length < 8)
      e.password_nuevo = 'Mínimo 8 caracteres'
    if (passForm.password_nuevo !== passForm.confirmar)
      e.confirmar = 'No coinciden'
    setErroresPass(e)
    return Object.keys(e).length === 0
  }

  const handleCambiarPass = async (e) => {
    e.preventDefault()
    if (!validarPass()) return
    setCargando(true)
    try {
      await axiosInstance.post('/auth/cambiar-password', {
        password_actual: passForm.password_actual,
        password_nuevo:  passForm.password_nuevo,
      })
      toast.success('Contraseña cambiada correctamente')
      setCambioPass(false)
      setPassForm({ password_actual: '', password_nuevo: '', confirmar: '' })
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al cambiar contraseña')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      {/* Tarjeta principal del perfil */}
      <div className="card">
        <div className="flex flex-col sm:flex-row items-center
                        sm:items-start gap-6">

          {/* Avatar con botón de foto */}
          <div className="relative flex-shrink-0">
            <div className="w-24 h-24 rounded-full bg-primary-100
                            flex items-center justify-center overflow-hidden
                            border-4 border-white shadow-md">
              {usuario?.foto_url
                ? <img src={usuario.foto_url} alt="Foto de perfil"
                       className="w-full h-full object-cover" />
                : <span className="text-3xl font-bold text-primary-600">
                    {iniciales(usuario?.nombre_completo)}
                  </span>
              }
            </div>
            <button
              onClick={() => fileRef.current.click()}
              className="absolute bottom-0 right-0 w-8 h-8 bg-primary-600
                         rounded-full flex items-center justify-center
                         text-white hover:bg-primary-700 transition-colors
                         shadow-md"
            >
              <MdCamera size={16} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFoto}
            />
          </div>

          {/* Info básica */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-secondary-800">
              {usuario?.nombre_completo}
            </h2>
            <p className="text-secondary-500">{usuario?.email}</p>
            <div className="flex flex-wrap gap-2 mt-2 justify-center
                            sm:justify-start">
              <span className="badge-info">{textoRol(usuario?.rol)}</span>
              {usuario?.primer_login
                ? <span className="badge-warning">Contraseña temporal</span>
                : <span className="badge-success">Cuenta activa</span>
              }
            </div>
            <p className="text-xs text-secondary-400 mt-2">
              Miembro desde {formatFecha(usuario?.creado_en)}
            </p>
          </div>

          {/* Botón editar */}
          <button
            onClick={() => editando ? handleGuardar() : setEditando(true)}
            disabled={cargando}
            className={editando ? 'btn-success' : 'btn-secondary'}
          >
            {editando
              ? <><MdSave size={18} className="inline mr-1" />
                  {cargando ? 'Guardando...' : 'Guardar'}
                </>
              : <><MdEdit size={18} className="inline mr-1" /> Editar</>
            }
          </button>
        </div>
      </div>

      {/* Datos del perfil */}
      <div className="card">
        <h3 className="section-title">Información personal</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            ['Nombre completo', 'nombre_completo', 'text', 'Nombre y apellido'],
            ['Teléfono', 'telefono', 'text', '+591 7...'],
            ['Dirección', 'direccion', 'text', 'La Paz, Bolivia'],
          ].map(([label, key, type, placeholder]) => (
            <div key={key}>
              <label className="label">{label}</label>
              {editando
                ? <input
                    type={type}
                    className="input-field"
                    value={form[key]}
                    onChange={e => setForm({ ...form, [key]: e.target.value })}
                    placeholder={placeholder}
                  />
                : <p className="text-secondary-700 py-2 px-3 bg-secondary-50
                                rounded-lg text-sm">
                    {usuario?.[key] || '—'}
                  </p>
              }
            </div>
          ))}

          <div>
            <label className="label">Género</label>
            {editando
              ? <select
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
              : <p className="text-secondary-700 py-2 px-3 bg-secondary-50
                              rounded-lg text-sm capitalize">
                  {usuario?.genero || '—'}
                </p>
            }
          </div>

          <div>
            <label className="label">Estado civil</label>
            {editando
              ? <select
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
              : <p className="text-secondary-700 py-2 px-3 bg-secondary-50
                              rounded-lg text-sm capitalize">
                  {usuario?.estado_civil || '—'}
                </p>
            }
          </div>
        </div>

        {editando && (
          <div className="flex gap-3 mt-4">
            <button
              onClick={() => setEditando(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button
              onClick={handleGuardar}
              disabled={cargando}
              className="btn-primary"
            >
              {cargando ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        )}
      </div>

      {/* Cambiar contraseña */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-secondary-700">
            Seguridad
          </h3>
          <button
            onClick={() => setCambioPass(!cambioPass)}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <MdLock size={16} />
            Cambiar contraseña
          </button>
        </div>

        {cambioPass && (
          <form onSubmit={handleCambiarPass} className="space-y-3 max-w-md">
            {[
              ['password_actual', 'Contraseña actual'],
              ['password_nuevo',  'Nueva contraseña'],
              ['confirmar',       'Confirmar nueva contraseña'],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="label">{label}</label>
                <input
                  type="password"
                  className={`input-field ${erroresPass[key] ? 'border-red-400' : ''}`}
                  value={passForm[key]}
                  onChange={e => setPassForm({ ...passForm, [key]: e.target.value })}
                  placeholder="••••••••"
                />
                {erroresPass[key] && (
                  <p className="text-red-500 text-xs mt-1">{erroresPass[key]}</p>
                )}
              </div>
            ))}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCambioPass(false)}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={cargando}
                className="btn-primary"
              >
                {cargando ? 'Cambiando...' : 'Cambiar contraseña'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

export default Perfil