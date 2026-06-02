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
import Incidencias         from './pages/incidencias/Incidencias'
import Cronograma          from './pages/cronograma/Cronograma'
import Prediccion          from './pages/prediccion/Prediccion'
import Reportes            from './pages/reportes/Reportes'
import Perfil              from './pages/perfil/Perfil'
import Configuracion       from './pages/configuracion/Configuracion'

function App() {
  return (
    <BrowserRouter future={{
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    }}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/cambiar-password"
                   element={<CambiarPassword />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/dashboard"   element={<Dashboard />} />
              <Route path="/proyectos"   element={<Proyectos />} />
              <Route path="/tareas"      element={<Tareas />} />
              <Route path="/cronograma"  element={<Cronograma />} />
              <Route path="/incidencias" element={<Incidencias />} />
              <Route path="/prediccion"  element={<Prediccion />} />
              <Route path="/reportes"    element={<Reportes />} />
              <Route path="/perfil"      element={<Perfil />} />

              <Route element={
                <ProtectedRoute rolesPermitidos={['admin']} />
              }>
                <Route path="/usuarios"
                       element={<Usuarios />} />
                <Route path="/configuracion"
                       element={<Configuracion />} />
              </Route>
            </Route>
          </Route>

          <Route path="/"
                 element={<Navigate to="/dashboard" replace />} />
          <Route path="*"
                 element={<Navigate to="/dashboard" replace />} />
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