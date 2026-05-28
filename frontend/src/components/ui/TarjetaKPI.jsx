import React from "react";

const colores = {
  blue:   { icono: 'bg-blue-500',    texto: 'text-blue-700'    },
  green:  { icono: 'bg-emerald-500', texto: 'text-emerald-700' },
  amber:  { icono: 'bg-amber-500',   texto: 'text-amber-700'   },
  red:    { icono: 'bg-red-500',     texto: 'text-red-700'     },
  purple: { icono: 'bg-purple-500',  texto: 'text-purple-700'  },
}

const TarjetaKPI = ({ titulo, valor, subtitulo, icono: Icono, color = 'blue' }) => {
  const c = colores[color] || colores.blue
  return (
    <div className="card flex items-center gap-4">
      <div className={`${c.icono} p-3 rounded-xl flex-shrink-0`}>
        {Icono && <Icono size={22} className="text-white" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-secondary-500 uppercase tracking-wider truncate">
          {titulo}
        </p>
        <p className={`text-2xl font-bold ${c.texto} mt-0.5`}>{valor}</p>
        {subtitulo && (
          <p className="text-xs text-secondary-400 mt-0.5 truncate">{subtitulo}</p>
        )}
      </div>
    </div>
  )
}

export default TarjetaKPI