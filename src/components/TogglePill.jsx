const TogglePill = ({ label, selected, onClick }) => {
  return (
    <button
      type='button'
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
        selected
          ? 'border-accent/70 bg-accent/20 text-accent'
          : 'border-slate-700/80 bg-slate-900/60 text-slate-300 hover:border-slate-500'
      }`}
    >
      {label}
    </button>
  )
}

export default TogglePill
