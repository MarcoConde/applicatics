import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const Login = () => {
  const navigate  = useNavigate()
  const { login } = useAuth()

  const [form, setForm]               = useState({ email: '', password: '' })
  const [cargando, setCargando]       = useState(false)
  const [errores, setErrores]         = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')

  const validar = () => {
    const e = {}
    if (!form.email) {
      e.email = 'El correo electronico es obligatorio'
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      e.email = 'El formato del correo no es valido'
    }
    if (!form.password) {
      e.password = 'La contrasena es obligatoria'
    }
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorGeneral('')
    setErrores({})
    if (!validar()) return
    setCargando(true)
    try {
      const usuarioLogueado = await login(form.email, form.password)

      if (usuarioLogueado?.primer_login) {
        navigate('/cambiar-password')
      } else {
        navigate('/dashboard')
      }

    } catch (err) {
      const status  = err.response?.status
      const detalle = err.response?.data?.detail || ''

      if (status === 401) {
        if (detalle.toLowerCase().includes('correo') ||
            detalle.toLowerCase().includes('cuenta') ||
            detalle.toLowerCase().includes('no existe')) {
          setErrores({ email: detalle || 'No existe una cuenta con este correo electronico' })
        } else if (detalle.toLowerCase().includes('contrasena') ||
                   detalle.toLowerCase().includes('incorrecta')) {
          setErrores({ password: detalle || 'La contrasena ingresada es incorrecta' })
        } else {
          setErrores({
            email:    'Correo electronico no encontrado',
            password: 'O la contrasena es incorrecta',
          })
        }
      } else if (status === 403) {
        setErrorGeneral('Tu cuenta esta desactivada. Contacta al administrador.')
      } else if (!err.response) {
        setErrorGeneral('No se pudo conectar con el servidor. Verifica tu conexion.')
      } else {
        setErrorGeneral('Error al iniciar sesion. Intentalo nuevamente.')
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1e3a5f 0%, #2b5c9e 100%)',
      padding: '20px',
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '40px',
        width: '100%',
        maxWidth: '420px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '64px', height: '64px',
            background: 'linear-gradient(135deg, #1e3a5f, #2b5c9e)',
            borderRadius: '16px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
          }}>
            <span style={{ fontSize: '28px' }}>📊</span>
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#1e3a5f', margin: 0 }}>
            Applicatics
          </h1>
          <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
            La Paz — Bolivia
          </p>
          <p style={{ fontSize: '14px', color: '#475569', marginTop: '8px' }}>
            Sistema de Administracion de Proyectos
          </p>
        </div>

        {errorGeneral && (
          <div style={{
            background: '#fef2f2', border: '1px solid #fecaca',
            borderRadius: '8px', padding: '12px 14px', marginBottom: '20px',
            display: 'flex', alignItems: 'center', gap: '8px',
          }}>
            <span style={{ fontSize: '18px' }}>⚠️</span>
            <p style={{ fontSize: '14px', color: '#b91c1c', margin: 0 }}>
              {errorGeneral}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block', fontSize: '14px',
              fontWeight: '500', color: '#374151', marginBottom: '6px',
            }}>
              Correo electronico
            </label>
            <input
              type="text"
              value={form.email}
              onChange={e => {
                setForm({ ...form, email: e.target.value })
                setErrores(prev => ({ ...prev, email: '' }))
                setErrorGeneral('')
              }}
              placeholder="ejemplo@applicatics.com"
              style={{
                width: '100%', padding: '10px 14px',
                border: '1.5px solid ' + (errores.email ? '#ef4444' : '#d1d5db'),
                borderRadius: '8px', fontSize: '14px', outline: 'none',
                boxSizing: 'border-box',
                background: errores.email ? '#fef2f2' : 'white',
                color: '#1e293b',
              }}
            />
            {errores.email && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                <span style={{ fontSize: '14px' }}>❌</span>
                <p style={{ fontSize: '13px', color: '#ef4444', margin: 0 }}>
                  {errores.email}
                </p>
              </div>
            )}
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{
              display: 'block', fontSize: '14px',
              fontWeight: '500', color: '#374151', marginBottom: '6px',
            }}>
              Contrasena
            </label>
            <input
              type="password"
              value={form.password}
              onChange={e => {
                setForm({ ...form, password: e.target.value })
                setErrores(prev => ({ ...prev, password: '' }))
                setErrorGeneral('')
              }}
              placeholder="********"
              style={{
                width: '100%', padding: '10px 14px',
                border: '1.5px solid ' + (errores.password ? '#ef4444' : '#d1d5db'),
                borderRadius: '8px', fontSize: '14px', outline: 'none',
                boxSizing: 'border-box',
                background: errores.password ? '#fef2f2' : 'white',
                color: '#1e293b',
              }}
            />
            {errores.password && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                <span style={{ fontSize: '14px' }}>❌</span>
                <p style={{ fontSize: '13px', color: '#ef4444', margin: 0 }}>
                  {errores.password}
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={cargando}
            style={{
              width: '100%', padding: '12px',
              background: cargando ? '#94a3b8' : 'linear-gradient(135deg, #1e3a5f, #2b5c9e)',
              color: 'white', border: 'none', borderRadius: '8px',
              fontSize: '15px', fontWeight: '600',
              cursor: cargando ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: '8px',
            }}
          >
            {cargando ? (
              <>
                <span style={{
                  width: '16px', height: '16px',
                  border: '2px solid white', borderTopColor: 'transparent',
                  borderRadius: '50%', display: 'inline-block',
                  animation: 'spin 0.8s linear infinite',
                }} />
                Iniciando sesion...
              </>
            ) : 'Ingresar al sistema'}
          </button>
        </form>

        <p style={{
          textAlign: 'center', fontSize: '12px',
          color: '#94a3b8', marginTop: '24px', marginBottom: 0,
        }}>
          Sistema Applicatics © 2026 — La Paz, Bolivia
        </p>
      </div>
      <style>{"@keyframes spin { to { transform: rotate(360deg); } }"}</style>
    </div>
  )
}

export default Login