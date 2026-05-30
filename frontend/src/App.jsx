import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import { AuthProvider }    from './context/AuthContext'
import ProtectedRoute      from './routes/ProtectedRoute'
import MainLayout          from './components/layout/MainLayout'
import Login               from './pages/auth/Login'
import CambiarPassword     from './pages/auth/CambiarPassword'
import Dashboard           from './pages/dashboard/Dashboard'
import Proyectos           from './pages/proyectos/Proyectos'
import Tareas              from './pages/tareas/Tareas'
import Usuarios            from './pages/usuarios/Usuarios'
import Prediccion          from './pages/prediccion/Prediccion'
import Perfil              from './pages/perfil/Perfil'

const Placeholder = ({ titulo }) => (
  <div className="card">
    <h2 className="page-title">{titulo}</h2>
    <p className="text-secondary-400 mt-2 text-sm">
      Módulo en construcción
    </p>
  </div>
)

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/cambiar-password" element={<CambiarPassword />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/dashboard"    element={<Dashboard />} />
              <Route path="/proyectos"    element={<Proyectos />} />
              <Route path="/tareas"       element={<Tareas />} />
              <Route path="/cronograma"   element={<Placeholder titulo="Cronograma" />} />
              <Route path="/incidencias"  element={<Placeholder titulo="Incidencias" />} />
              <Route path="/prediccion"   element={<Prediccion />} />
              <Route path="/reportes"     element={<Placeholder titulo="Reportes" />} />
              <Route path="/perfil"       element={<Perfil />} />

              <Route element={<ProtectedRoute rolesPermitidos={['admin']} />}>
                <Route path="/usuarios"      element={<Usuarios />} />
                <Route path="/configuracion" element={<Placeholder titulo="Configuración" />} />
              </Route>
            </Route>
          </Route>

          <Route path="/"  element={<Navigate to="/dashboard" replace />} />
          <Route path="*"  element={<Navigate to="/dashboard" replace />} />
        </Routes>

        <ToastContainer
          position="top-right"
          autoClose={4000}
          theme="light"
        />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App