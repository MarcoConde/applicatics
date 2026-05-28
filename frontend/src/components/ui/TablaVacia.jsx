import React from "react";
import { MdInbox } from 'react-icons/md'

const TablaVacia = ({ mensaje = 'No hay datos disponibles' }) => (
  <div className="flex flex-col items-center justify-center py-16 text-secondary-400">
    <MdInbox size={48} className="mb-3 opacity-40" />
    <p className="text-sm">{mensaje}</p>
  </div>
)

export default TablaVacia