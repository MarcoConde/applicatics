import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { MdEmail, MdLock, MdVisibility, MdVisibilityOff } from "react-icons/md";
import { toast } from "react-toastify";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errores, setErrores] = useState({});
  const [verPass, setVerPass] = useState(false);
  const [cargando, setCargando] = useState(false);

  // Validación antes de enviar
  const validar = () => {
    const e = {};
    if (!form.email) e.email = "El correo es obligatorio";
    else if (!/\S+@\S+\.\S+/.test(form.email))
      e.email = "Ingresa un correo válido";
    if (!form.password) e.password = "La contraseña es obligatoria";
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validar()) return;

    setCargando(true);
    try {
      const usuario = await login(form.email, form.password);

      if (usuario.primer_login) {
        toast.info("Por seguridad debes cambiar tu contraseña");
        navigate("/cambiar-password");
      } else {
        toast.success(`¡Bienvenido, ${usuario.nombre_completo}!`);
        navigate("/dashboard");
      }
    } catch (err) {
      const msg = err.response?.data?.detail || "Credenciales incorrectas";
      toast.error(msg);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-secondary-800
                 via-secondary-900 to-primary-900 flex items-center
                 justify-center p-4"
    >
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center
                       justify-center mx-auto mb-4 shadow-xl"
          >
            <span className="text-white text-2xl font-bold">A</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Applicatics</h1>
          <p className="text-secondary-400 mt-1 text-sm">
            Sistema de Administración de Proyectos · La Paz, Bolivia
          </p>
        </div>

        {/* Tarjeta del formulario */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-xl font-semibold text-secondary-800 mb-6">
            Iniciar sesión
          </h2>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Campo email */}
            <div>
              <label className="label">Correo electrónico</label>
              <div className="relative">
                <MdEmail
                  className="absolute left-3 top-1/2 -translate-y-1/2
                             text-secondary-400"
                  size={18}
                />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="correo@empresa.com"
                  className={`input-field pl-10
                    ${errores.email ? "border-red-400 focus:ring-red-400" : ""}`}
                />
              </div>
              {errores.email && (
                <p className="text-red-500 text-xs mt-1">{errores.email}</p>
              )}
            </div>

            {/* Campo contraseña */}
            <div>
              <label className="label">Contraseña</label>
              <div className="relative">
                <MdLock
                  className="absolute left-3 top-1/2 -translate-y-1/2
                             text-secondary-400"
                  size={18}
                />
                <input
                  type={verPass ? "text" : "password"}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder="••••••••"
                  className={`input-field pl-10 pr-10
                    ${
                      errores.password
                        ? "border-red-400 focus:ring-red-400"
                        : ""
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setVerPass(!verPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2
                             text-secondary-400 hover:text-secondary-600"
                >
                  {verPass ? (
                    <MdVisibilityOff size={18} />
                  ) : (
                    <MdVisibility size={18} />
                  )}
                </button>
              </div>
              {errores.password && (
                <p className="text-red-500 text-xs mt-1">{errores.password}</p>
              )}
            </div>

            {/* Botón ingresar */}
            <button
              type="submit"
              disabled={cargando}
              className="btn-primary w-full py-3 text-base mt-2"
            >
              {cargando ? (
                <span className="flex items-center justify-center gap-2">
                  <span
                    className="animate-spin rounded-full h-4 w-4
                               border-b-2 border-white"
                  />
                  Verificando...
                </span>
              ) : (
                "Ingresar al sistema"
              )}
            </button>
          </form>

          <p className="text-center text-xs text-secondary-400 mt-6">
            Acceso seguro con JWT · Applicatics Bolivia 2025
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
