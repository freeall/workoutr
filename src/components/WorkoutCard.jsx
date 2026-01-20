import { formatSeconds } from '../utils/workout'

const WorkoutCard = ({ item, index, onSelect }) => {
  return (
    <button
      type='button'
      onClick={() => onSelect?.(item)}
      className='flex w-full items-center gap-4 rounded-2xl border border-slate-700/60 bg-slate-900/50 p-4 text-left transition hover:border-slate-500/70 hover:bg-slate-900/70'
    >
      <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/80'>
        <img
          src={item.fullVideoImageUrl}
          alt={item.name}
          className='h-10 w-10 object-contain'
        />
      </div>
      <div className='flex-1'>
        <p className='text-sm font-semibold text-white'>{item.name}</p>
        <p className='text-xs text-slate-400'>
          {item.reps} reps · {formatSeconds(item.totalTime)}
        </p>
      </div>
      <div className='text-xs font-semibold text-slate-400'>#{index + 1}</div>
    </button>
  )
}

export default WorkoutCard
