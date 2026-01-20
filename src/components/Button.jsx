const toneClasses = {
  primary: 'bg-accent text-slate-950 hover:bg-accentSoft',
  ghost: 'bg-transparent text-slate-200 hover:text-white',
  surface: 'bg-surfaceLight text-slate-100 hover:bg-surface'
}

const sizeClasses = {
  md: 'px-5 py-3 text-sm',
  lg: 'px-6 py-4 text-base'
}

const Button = ({
  children,
  tone = 'primary',
  size = 'md',
  className = '',
  ...props
}) => {
  return (
    <button
      className={`rounded-full font-semibold transition ${toneClasses[tone]} ${
        sizeClasses[size]
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export default Button
