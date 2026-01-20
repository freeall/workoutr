import { useMemo, useState } from 'react'

const labelMap = {
  BODY_ONLY: 'Bodyweight',
  EZ_BAR: 'EZ bar',
  PULLUP_BAR: 'Pull-up bar'
}

const formatTag = (value) => {
  if (!value) return ''
  if (labelMap[value]) return labelMap[value]
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

const tagStyles = {
  type: 'bg-purple-600/90 text-white',
  primary: 'bg-sky-700/90 text-white',
  secondary: 'bg-blue-700/90 text-white',
  equipment: 'bg-amber-600/90 text-white',
  mechanics: 'bg-emerald-600/90 text-white'
}

const WorkoutOverlay = ({ exercise, onClose }) => {
  const [copied, setCopied] = useState(false)
  const videoUrl = useMemo(() => {
    if (!exercise?.fullVideoUrl) return ''
    try {
      const url = new URL(exercise.fullVideoUrl)
      url.searchParams.delete('autoplay')
      return url.toString()
    } catch (error) {
      return exercise.fullVideoUrl
        .replace(/([?&])autoplay=1(&?)/, '$1')
        .replace(/[\?&]$/, '')
    }
  }, [exercise])

  const tags = useMemo(() => {
    if (!exercise) return []
    return [
      ...(exercise.type ? [{ kind: 'type', label: formatTag(exercise.type) }] : []),
      ...(exercise.primaryMuscle ? [{ kind: 'primary', label: formatTag(exercise.primaryMuscle) }] : []),
      ...(exercise.secondaryMuscles || []).map((item) => ({
        kind: 'secondary',
        label: formatTag(item)
      })),
      ...(exercise.equipment || []).map((item) => ({
        kind: 'equipment',
        label: formatTag(item)
      })),
      ...(exercise.mechanicsType || []).map((item) => ({
        kind: 'mechanics',
        label: formatTag(item)
      }))
    ]
  }, [exercise])

  if (!exercise) return null

  const handleCopy = async () => {
    if (!exercise.fullVideoUrl) return
    try {
      await navigator.clipboard.writeText(exercise.fullVideoUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (error) {
      setCopied(false)
    }
  }

  return (
    <div
      className='fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/70 px-4 py-10 backdrop-blur'
      onClick={onClose}
    >
      <div
        className='w-full max-w-3xl rounded-3xl border border-slate-700/70 bg-slate-900/95 shadow-2xl'
        onClick={(event) => event.stopPropagation()}
      >
        <div className='flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-5'>
          <div>
            <h3 className='text-2xl font-semibold text-white'>{exercise.name}</h3>
            <div className='mt-3 flex flex-wrap gap-2'>
              {tags.map((tag, index) => (
                <span
                  key={`${tag.label}-${index}`}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    tagStyles[tag.kind]
                  }`}
                >
                  {tag.label}
                </span>
              ))}
            </div>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1 text-sm text-slate-200 hover:border-slate-500'
          >
            x
          </button>
        </div>

        <div className='px-6 pb-8 pt-6'>
          {exercise.introduction && (
            <div
              className='text-sm leading-relaxed text-slate-200 [&_strong]:text-white'
              dangerouslySetInnerHTML={{ __html: exercise.introduction }}
            />
          )}

          <div className='mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-black'>
            {videoUrl ? (
              <iframe
                title={exercise.name}
                src={videoUrl}
                className='aspect-video w-full'
                allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                allowFullScreen
              />
            ) : (
              <img
                src={exercise.fullVideoImageUrl}
                alt={exercise.name}
                className='aspect-video w-full object-cover'
              />
            )}
          </div>

          <div className='mt-4 flex items-center justify-between text-xs text-slate-400'>
            <span>{exercise.slug}</span>
            <button
              type='button'
              onClick={handleCopy}
              className='rounded-full border border-slate-700 px-3 py-1 text-slate-200 hover:border-slate-500'
            >
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>

          {exercise.description && (
            <div
              className='mt-6 rounded-2xl border border-slate-800 bg-slate-950/40 p-5 text-sm text-slate-200 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mt-2'
              dangerouslySetInnerHTML={{ __html: exercise.description }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export default WorkoutOverlay
