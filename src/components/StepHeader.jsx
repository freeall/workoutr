const StepHeader = ({ step, title, subtitle }) => {
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-center gap-3'>
        <div className='flex h-12 w-12 items-center justify-center rounded-full border border-slate-600 text-lg font-semibold'>
          {step}
        </div>
        <div className='h-px flex-1 bg-slate-700/60' />
      </div>
      <div>
        <h2 className='text-xl font-semibold text-white'>{title}</h2>
        <p className='text-sm text-slate-400'>{subtitle}</p>
      </div>
    </div>
  )
}

export default StepHeader
