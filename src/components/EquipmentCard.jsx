const EquipmentCard = ({ item, selected, onToggle }) => {
  return (
    <button
      type='button'
      onClick={() => onToggle(item.id)}
      className={`group flex flex-col items-center gap-4 rounded-2xl border p-4 transition ${
        selected
          ? 'border-accent/70 bg-slate-800/70 shadow-glow'
          : 'border-slate-700/70 bg-slate-900/50 hover:border-slate-500'
      }`}
    >
      <div
        className={`h-3 w-3 rounded-full ${
          selected ? 'bg-accent' : 'bg-slate-600'
        }`}
      />
      <div className='flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-800/60'>
        <img src={item.image} alt={item.name} className='h-14 w-14 object-contain' />
      </div>
      <span className='text-sm font-medium text-slate-200'>{item.name}</span>
    </button>
  )
}

export default EquipmentCard
