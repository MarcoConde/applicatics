import React, { useEffect } from 'react'
import { MdClose } from 'react-icons/md'

const tamanios = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

const Modal = ({ abierto, onCerrar, titulo, children, tamanio = 'md' }) => {
  useEffect(() => {
    document.body.style.overflow = abierto ? 'hidden' : 'unset'
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [abierto])

  if (!abierto) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onCerrar}
      />
      <div className={`relative bg-white rounded-xl shadow-xl w-full ${tamanios[tamanio]} max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between p-5 border-b border-secondary-200 flex-shrink-0">
          <h3 className="text-lg font-semibold text-secondary-800">{titulo}</h3>
          <button
            onClick={onCerrar}
            className="p-1.5 rounded-lg hover:bg-secondary-100 text-secondary-500 transition-colors"
          >
            <MdClose size={20} />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-5">
          {children}
        </div>
      </div>
    </div>
  )
}

export default Modal