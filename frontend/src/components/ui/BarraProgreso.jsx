import React from "react";

const BarraProgreso = ({ valor = 0, mostrarTexto = true }) => {
  const color =
    valor >= 80 ? 'bg-emerald-500' :
    valor >= 40 ? 'bg-amber-500' :
    'bg-red-500'

  return (
    <div className="w-full">
      <div className="w-full bg-secondary-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.min(valor, 100)}%` }}
        />
      </div>
      {mostrarTexto && (
        <span className="text-xs text-secondary-500 mt-0.5 block">
          {valor}%
        </span>
      )}
    </div>
  )
}

export default BarraProgreso