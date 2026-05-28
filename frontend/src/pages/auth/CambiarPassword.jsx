import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import axiosInstance from "../../api/axiosInstance";
import { MdLock, MdVisibility, MdVisibilityOff } from "react-icons/md";
import { toast } from "react-toastify";

const CambiarPassword = () => {
  const { actualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    password_actual: "",
    password_nuevo: "",
    confirmar: "",
  });
  const [errores, setErrores] = useState({});
  const [ver, setVer] = useState({});
  const [cargando, setCargando] = useState(false);

  const validar = () => {
    const e = {};
    if (!form.password_actual)
      e.password_actual = "Ingresa tu contraseña actual (temporal)";
    if (!form.password_nuevo) e.password_nuevo = "Ingresa la nueva contraseña";
    else if (form.password_nuevo.length < 8)
      e.password_nuevo = "Mínimo 8 caracteres";
    else if (!/(?=.*[A-Z])(?=.*[0-9])/.test(form.password_nuevo))
      e.password_nuevo = "Debe incluir al menos una mayúscula y un número";
    if (!form.confirmar) e.confirmar = "Confirma la nueva contraseña";
    else if (form.password_nuevo !== form.confirmar)
      e.confirmar = "Las contraseñas no coinciden";
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validar()) return;
    setCargando(true);
    try {
      await axiosInstance.post("/auth/cambiar-password", {
        password_actual: form.password_actual,
        password_nuevo: form.password_nuevo,
      });
      actualizarUsuario({ primer_login: false });
      toast.success("¡Contraseña actualizada! Bienvenido al sistema.");
      navigate("/dashboard");
    } catch (err) {
      toast.error(
        err.response?.data?.detail || "Error al cambiar la contraseña",
      );
    } finally {
      setCargando(false);
    }
  };

  // Función para crear cada campo de contraseña
  const campoClave = (key, etiqueta, placeholder) => (
    <div>
      <label className="label">{etiqueta}</label>
      <div className="relative">
        <MdLock
          className="absolute left-3 top-1/2 -translate-y-1/2
                     text-secondary-400"
          size={18}
        />
        <input
          type={ver[key] ? "text" : "password"}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          placeholder={placeholder}
          className={`input-field pl-10 pr-10
            ${errores[key] ? "border-red-400" : ""}`}
        />
        <button
          type="button"
          onClick={() => setVer({ ...ver, [key]: !ver[key] })}
          className="absolute right-3 top-1/2 -translate-y-1/2
                     text-secondary-400 hover:text-secondary-600"
        >
          {ver[key] ? (
            <MdVisibilityOff size={18} />
          ) : (
            <MdVisibility size={18} />
          )}
        </button>
      </div>
      {errores[key] && (
        <p className="text-red-500 text-xs mt-1">{errores[key]}</p>
      )}
    </div>
  );

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-secondary-800
                 to-primary-900 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        {/* Ícono y título */}
        <div className="text-center mb-6">
          <div
            className="w-14 h-14 bg-amber-100 rounded-full flex items-center
                       justify-center mx-auto mb-3"
          >
            <MdLock size={28} className="text-amber-600" />
          </div>
          <h2 className="text-xl font-bold text-secondary-800">
            Cambia tu contraseña
          </h2>
          <p className="text-sm text-secondary-500 mt-1">
            Es obligatorio cambiarla en el primer acceso
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {campoClave(
            "password_actual",
            "Contraseña temporal (la que te asignaron)",
            "••••••••",
          )}
          {campoClave(
            "password_nuevo",
            "Nueva contraseña",
            "Mínimo 8 caracteres, 1 mayúscula, 1 número",
          )}
          {campoClave(
            "confirmar",
            "Confirmar nueva contraseña",
            "Repite la nueva contraseña",
          )}

          {/* Requisitos */}
          <div
            className="bg-blue-50 border border-blue-200 rounded-lg
                       p-3 text-xs text-blue-700 space-y-1"
          >
            <p className="font-medium">Requisitos de la contraseña:</p>
            <p>✔ Mínimo 8 caracteres</p>
            <p>✔ Al menos una letra mayúscula</p>
            <p>✔ Al menos un número</p>
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="btn-primary w-full py-3"
          >
            {cargando
              ? "Guardando..."
              : "Cambiar contraseña y entrar al sistema"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CambiarPassword;
