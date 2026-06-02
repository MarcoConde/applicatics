import { iniciales } from '../../utils/helpers'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const tamanios = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-xl',
  xl: 'w-24 h-24 text-3xl',
}

const Avatar = ({ nombre, fotoUrl, tamanio = 'md', className = '' }) => {
  const cls = tamanios[tamanio] || tamanios.md
  const url = fotoUrl
    ? (fotoUrl.startsWith('http') ? fotoUrl : `${API_URL}${fotoUrl}`)
    : null

  return (
    <div className={`${cls} rounded-full bg-primary-100 flex items-center justify-center overflow-hidden flex-shrink-0 ${className}`}>
      {url && (
        <img
          src={url}
          alt={nombre || 'Avatar'}
          className="w-full h-full object-cover"
          onError={(e) => { e.target.style.display = 'none' }}
        />
      )}
      {!url && (
        <span className="font-bold text-primary-600 select-none">
          {iniciales(nombre)}
        </span>
      )}
    </div>
  )
}

export default Avatar