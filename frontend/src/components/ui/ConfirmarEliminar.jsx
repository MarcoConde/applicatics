import React from "react";
import Modal from './Modal'
import { MdWarning } from 'react-icons/md'

const ConfirmarEliminar = ({
  abierto,
  onCerrar,
  onConfirmar,
  titulo = 'Eliminar registro',
  mensaje = 'Esta accion no se puede deshacer.',
  cargando = false,
}) => (
  <Modal abierto={abierto} onCerrar={onCerrar} titulo={titulo} tamanio="sm">
    <div className="text-center">
      <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <MdWarning size={28} className="text-red-600" />
      </div>
      <p className="text-secondary-600 text-sm mb-6">{mensaje}</p>
      <div className="flex gap-3 justify-center">
        <button onClick={onCerrar} className="btn-secondary px-6">
          Cancelar
        </button>
        <button onClick={onConfirmar} disabled={cargando} className="btn-danger px-6">
          {cargando ? 'Eliminando...' : 'Si, eliminar'}
        </button>
      </div>
    </div>
  </Modal>
)

export default ConfirmarEliminar