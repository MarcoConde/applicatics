import React from "react";
import { useAuth } from '../../context/AuthContext'
import { formatFecha } from '../../utils/helpers'
import {
  MdSecurity, MdStorage, MdPsychology,
  MdInfo, MdCheckCircle,
} from 'react-icons/md'

const Configuracion = () => {
  const { usuario } = useAuth()

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="page-title">Configuración del Sistema</h1>
        <p className="text-secondary-400 text-sm mt-1">
          Información técnica y configuración — solo administradores
        </p>
      </div>

      {/* Info del sistema */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <MdInfo size={22} className="text-primary-500" />
          <h3 className="section-title mb-0">Información del sistema</h3>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            ['Sistema',      'Applicatics — La Paz, Bolivia'],
            ['Versión',      '1.0.0'],
            ['Frontend',     'React 18 + Vite + TailwindCSS 3'],
            ['Backend',      'FastAPI 0.95 + Python 3.10'],
            ['Base de datos','PostgreSQL 14'],
            ['ML',           'Scikit-learn 1.2 — Regresión Logística'],
            ['Autenticación','JWT + bcrypt'],
            ['Admin',        usuario?.email],
          ].map(([k, v]) => (
            <div key={k} className="py-2 border-b border-secondary-100">
              <span className="text-secondary-500 font-medium">{k}: </span>
              <span className="text-secondary-700">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Seguridad */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <MdSecurity size={22} className="text-emerald-500" />
          <h3 className="section-title mb-0">Seguridad activa</h3>
        </div>
        <div className="space-y-2">
          {[
            'Autenticación JWT con expiración de 60 minutos',
            'Contraseñas hasheadas con bcrypt (coste 12)',
            'Control de acceso basado en roles (RBAC)',
            'Protección CORS configurada',
            'Validación de datos con Pydantic',
            'ORM SQLAlchemy — protección contra SQL Injection',
            'Auditoría de actividad en tabla audit_log',
            'Variables de entorno para credenciales sensibles',
            'Primer login obliga cambio de contraseña',
          ].map(item => (
            <div key={item}
                 className="flex items-center gap-2 text-sm
                            text-secondary-700">
              <MdCheckCircle size={16} className="text-emerald-500
                                                  flex-shrink-0" />
              {item}
            </div>
          ))}
        </div>
      </div>

      {/* Modelo ML */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <MdPsychology size={22} className="text-purple-500" />
          <h3 className="section-title mb-0">
            Modelo de Regresión Logística
          </h3>
        </div>
        <div className="space-y-2 text-sm text-secondary-700">
          {[
            ['Algoritmo',   'Regresión Logística (sklearn)'],
            ['Variables',   '9 features por proyecto'],
            ['Dataset',     '500 muestras de entrenamiento'],
            ['División',    '80% entrenamiento / 20% prueba'],
            ['Accuracy',    '~100% en datos sintéticos'],
            ['Umbral alto', '≥ 65% probabilidad → riesgo alto'],
            ['Umbral medio','35% - 64% → riesgo medio'],
            ['Umbral bajo', '< 35% → riesgo bajo'],
          ].map(([k, v]) => (
            <div key={k}
                 className="flex justify-between py-1.5
                            border-b border-secondary-100 last:border-0">
              <span className="text-secondary-500 font-medium">{k}</span>
              <span>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Configuracion