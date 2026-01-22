import { useEffect, useMemo, useRef, useState } from 'react'
import Button from './components/Button'
import StepHeader from './components/StepHeader'
import EquipmentCard from './components/EquipmentCard'
import TogglePill from './components/TogglePill'
import WorkoutCard from './components/WorkoutCard'
import WorkoutOverlay from './components/WorkoutOverlay'
import { bodyParts } from './data/bodyParts'
import { equipmentOptions } from './data/equipment'
import exercises from '../data/exercises.json'
import { generateWorkout, formatSeconds, REST_TIME } from './utils/workout'

const STORAGE_KEY = 'workoutr-state'

const defaultState = {
  stats: {
    height: '',
    weight: '',
  },
  equipment: [],
  muscles: [],
  lengthMinutes: 20,
  workout: [],
  completed: [],
}

const loadState = () => {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return defaultState
  try {
    return { ...defaultState, ...JSON.parse(raw) }
  } catch (error) {
    return defaultState
  }
}

const saveState = (state) => {
  const workoutIds = state.workout.map((item) => item.exerciseId)
  const completedIds = state.completed.map((item) => item.exerciseId)
  const payload = {
    ...state,
    workout: undefined,
    completed: undefined,
    workoutIds,
    completedIds,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
}

const formatNumber = (value) => (value === '' ? '' : Number(value))

const getCompletedCount = (runState, total) => {
  if (runState.phase === 'done') return total
  if (runState.phase === 'rest') return Math.min(runState.currentIndex, total)
  return Math.max(0, runState.currentIndex)
}

const buildWorkoutFromIds = (ids, lengthMinutes) => {
  if (!ids?.length) return []
  const targetSeconds = Math.max(5, lengthMinutes) * 60
  const targetPerExercise = targetSeconds / ids.length
  const exerciseMap = new Map(
    exercises.map((exercise) => [exercise.id, exercise]),
  )

  return ids
    .map((id, index) => {
      const exercise = exerciseMap.get(id)
      if (!exercise) return null
      const exerciseSeconds = Math.max(15, Math.round(targetPerExercise))

      return {
        id: `${exercise.id}-rehydrated-${index}`,
        exerciseId: exercise.id,
        name: exercise.name,
        description: exercise.description,
        introduction: exercise.introduction,
        slug: exercise.slug,
        type: exercise.type,
        mechanicsType: exercise.mechanicsType,
        durationSeconds: exerciseSeconds,
        primaryMuscle: exercise.primaryMuscle,
        secondaryMuscles: exercise.secondaryMuscles,
        equipment: exercise.equipment,
        fullVideoImageUrl: exercise.fullVideoImageUrl,
        fullVideoUrl: exercise.fullVideoUrl,
        totalTime: exerciseSeconds,
      }
    })
    .filter(Boolean)
}

const getLoopingVideoUrl = (videoUrl) => {
  if (!videoUrl) return ''
  try {
    const url = new URL(videoUrl)
    const parts = url.pathname.split('/')
    const id = parts[parts.length - 1]
    url.searchParams.set('autoplay', '1')
    url.searchParams.set('mute', '1')
    url.searchParams.set('loop', '1')
    if (id) url.searchParams.set('playlist', id)
    url.searchParams.set('controls', '0')
    url.searchParams.set('modestbranding', '1')
    return url.toString()
  } catch (error) {
    return videoUrl
  }
}

const WorkoutApp = () => {
  const [step, setStep] = useState(1)
  const [view, setView] = useState('create')
  const [state, setState] = useState(() => {
    const stored = loadState()
    if (stored.workoutIds || stored.completedIds) {
      return {
        ...stored,
        workout: buildWorkoutFromIds(stored.workoutIds, stored.lengthMinutes),
        completed: buildWorkoutFromIds(
          stored.completedIds,
          stored.lengthMinutes,
        ),
      }
    }
    return stored
  })
  const [bodySvg, setBodySvg] = useState('')
  const svgRef = useRef(null)
  const [activeExercise, setActiveExercise] = useState(null)
  const [runState, setRunState] = useState({
    phase: 'idle',
    currentIndex: 0,
    exerciseRemaining: 0,
    restRemaining: REST_TIME,
    isPaused: false,
  })

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    let isMounted = true

    fetch('/images/body-parts.svg')
      .then((response) => response.text())
      .then((markup) => {
        if (isMounted) setBodySvg(markup)
      })
      .catch(() => {
        if (isMounted) setBodySvg('')
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (view !== 'create' || step !== 3) return
    if (!svgRef.current) return

    const nodes = svgRef.current.querySelectorAll('[data-elem]')
    nodes.forEach((node) => {
      const key = node.getAttribute('data-elem')
      if (!key) return

      node.classList.toggle('is-active', state.muscles.includes(key))
    })
  }, [bodySvg, state.muscles, step, view])

  useEffect(() => {
    if (
      view !== 'run' ||
      runState.phase === 'idle' ||
      runState.phase === 'done'
    ) {
      return undefined
    }

    if (runState.isPaused) {
      return undefined
    }

    const timer = setInterval(() => {
      setRunState((prev) => {
        if (prev.phase === 'exercise') {
          if (prev.exerciseRemaining > 1) {
            return { ...prev, exerciseRemaining: prev.exerciseRemaining - 1 }
          }

          const nextIndex = prev.currentIndex + 1
          const nextPhase = nextIndex >= state.workout.length ? 'done' : 'rest'

          if (nextPhase === 'done') {
            return {
              ...prev,
              phase: 'done',
            }
          }

          return {
            ...prev,
            phase: 'rest',
            restRemaining: REST_TIME,
            currentIndex: nextIndex,
          }
        }

        if (prev.phase === 'rest') {
          if (prev.restRemaining > 1) {
            return { ...prev, restRemaining: prev.restRemaining - 1 }
          }

          const nextExercise = state.workout[prev.currentIndex]
          return {
            ...prev,
            phase: 'exercise',
            exerciseRemaining:
              nextExercise?.durationSeconds || prev.exerciseRemaining,
          }
        }

        return prev
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [runState.isPaused, runState.phase, state.workout, view])

  useEffect(() => {
    if (runState.phase !== 'done') return

    const completedCount = getCompletedCount(runState, state.workout.length)
    const completed = state.workout.slice(0, completedCount)
    setState((prev) => ({ ...prev, completed }))
    setView('summary')
  }, [runState, state.workout])

  const totalWorkoutTime = useMemo(() => {
    if (!state.workout.length) return 0
    const base = state.workout.reduce((sum, item) => sum + item.totalTime, 0)
    const restTotal = Math.max(0, state.workout.length - 1) * REST_TIME
    return base + restTotal
  }, [state.workout])

  const handleGenerate = () => {
    const { workout } = generateWorkout({
      equipment: state.equipment,
      muscles: state.muscles,
      lengthMinutes: state.lengthMinutes,
    })

    setState((prev) => ({ ...prev, workout, completed: [] }))
    setView('preview')
  }

  const handleStart = () => {
    const first = state.workout[0]
    if (!first) return

    setRunState({
      phase: 'exercise',
      currentIndex: 0,
      exerciseRemaining: first.durationSeconds,
      restRemaining: REST_TIME,
      isPaused: false,
    })
    setView('run')
  }

  const handleStop = () => {
    const completedCount = getCompletedCount(runState, state.workout.length)
    const completed = state.workout.slice(0, completedCount)
    setState((prev) => ({ ...prev, completed }))
    setView('summary')
    setRunState((prev) => ({ ...prev, phase: 'idle' }))
  }

  const handleSkip = () => {
    const nextIndex = runState.currentIndex + 1
    if (nextIndex >= state.workout.length) {
      setRunState((prev) => ({ ...prev, phase: 'done' }))
      return
    }

    setRunState((prev) => ({
      ...prev,
      phase: 'rest',
      restRemaining: REST_TIME,
      currentIndex: nextIndex,
      isPaused: false,
    }))
  }

  const handleBodyClick = (event) => {
    const target = event.target.closest('[data-elem]')
    if (!target || !svgRef.current?.contains(target)) return

    const key = target.getAttribute('data-elem')
    if (!key) return

    setState((prev) => ({
      ...prev,
      muscles: prev.muscles.includes(key)
        ? prev.muscles.filter((entry) => entry !== key)
        : [...prev.muscles, key],
    }))
  }

  const currentExercise = state.workout[runState.currentIndex]

  return (
    <div className="min-h-screen bg-base text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-10 px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
              Workoutr
            </p>
            <h1 className="text-3xl font-semibold text-white">
              Workout Creator
            </h1>
          </div>
          <div className="rounded-full border border-slate-700 bg-slate-900/60 px-5 py-2 text-xs text-slate-400">
            Build · Preview · Play
          </div>
        </header>

        {view === 'create' && (
          <div className="rounded-3xl border border-slate-700/70 bg-slate-900/60 p-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {[1, 2, 3].map((value) => (
                    <div
                      key={value}
                      className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-semibold transition ${
                        step === value
                          ? 'border-accent bg-accent text-slate-950'
                          : 'border-slate-600 text-slate-400'
                      }`}
                    >
                      {value}
                    </div>
                  ))}
                </div>
                <div className="hidden h-px flex-1 bg-slate-700/60 md:block" />
              </div>

              <div className="mt-8 flex flex-col gap-8">
                {step === 1 && (
                  <div className="flex flex-col gap-6">
                    <StepHeader
                      step="1"
                      title="Body"
                      subtitle="Enter your current stats"
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-slate-700/70 bg-slate-900/50 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                          Weight
                        </p>
                        <div className="mt-3 flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={state.stats.weight}
                            onChange={(event) =>
                              setState((prev) => ({
                                ...prev,
                                stats: {
                                  ...prev.stats,
                                  weight: formatNumber(event.target.value),
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-700 bg-slate-950/40 px-4 py-3 text-lg font-semibold text-white focus:border-accent focus:outline-none"
                            placeholder="78"
                          />
                          <span className="text-sm text-slate-400">kg</span>
                        </div>
                      </div>
                      <div className="rounded-2xl border border-slate-700/70 bg-slate-900/50 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                          Height
                        </p>
                        <div className="mt-3 flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={state.stats.height}
                            onChange={(event) =>
                              setState((prev) => ({
                                ...prev,
                                stats: {
                                  ...prev.stats,
                                  height: formatNumber(event.target.value),
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-700 bg-slate-950/40 px-4 py-3 text-lg font-semibold text-white focus:border-accent focus:outline-none"
                            placeholder="180"
                          />
                          <span className="text-sm text-slate-400">cm</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="flex flex-col gap-6">
                    <StepHeader
                      step="2"
                      title="Equipment"
                      subtitle="Select your equipment"
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      {equipmentOptions.map((item) => (
                        <EquipmentCard
                          key={item.id}
                          item={item}
                          selected={state.equipment.includes(item.id)}
                          onToggle={(id) =>
                            setState((prev) => ({
                              ...prev,
                              equipment: prev.equipment.includes(id)
                                ? prev.equipment.filter((entry) => entry !== id)
                                : [...prev.equipment, id],
                            }))
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="flex flex-col gap-6">
                    <StepHeader
                      step="3"
                      title="Muscles"
                      subtitle="Choose your training focus"
                    />
                    <div className="rounded-3xl border border-slate-700/70 bg-slate-900/40 p-4">
                      {bodySvg ? (
                        <div
                          ref={svgRef}
                          onClick={handleBodyClick}
                          className="group flex items-center justify-center"
                          dangerouslySetInnerHTML={{ __html: bodySvg }}
                        />
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-700/70 bg-slate-900/30 p-6 text-center text-sm text-slate-400">
                          Body map missing — ensure
                          `public/images/body-parts.svg` is available.
                        </div>
                      )}
                    </div>
                    <div className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-4">
                      <div className="flex items-center justify-between text-sm text-slate-400">
                        <span>Workout length</span>
                        <span className="font-semibold text-white">
                          {state.lengthMinutes} min
                        </span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="60"
                        step="5"
                        value={state.lengthMinutes}
                        onChange={(event) =>
                          setState((prev) => ({
                            ...prev,
                            lengthMinutes: Number(event.target.value),
                          }))
                        }
                        className="mt-3 w-full accent-accent"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <Button
                    tone="ghost"
                    onClick={() => setStep((prev) => Math.max(1, prev - 1))}
                    disabled={step === 1}
                    className={step === 1 ? 'opacity-40' : ''}
                  >
                    Previous
                  </Button>
                  {step < 3 ? (
                    <Button
                      onClick={() => setStep((prev) => Math.min(3, prev + 1))}
                    >
                      Continue
                    </Button>
                  ) : (
                    <Button onClick={handleGenerate}>Generate</Button>
                  )}
                </div>
              </div>
          </div>
        )}

        {view === 'preview' && (
          <div className="rounded-3xl border border-slate-700/70 bg-slate-900/60 p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    Workout preview
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">
                    Your session is ready.
                  </h2>
                  <p className="mt-2 text-sm text-slate-400">
                    {state.workout.length} moves ·{' '}
                    {formatSeconds(totalWorkoutTime)}
                  </p>
                </div>
                <Button tone="ghost" onClick={() => setView('create')}>
                  Edit
                </Button>
              </div>
            <div className="mt-6 flex flex-col gap-4">
              {state.workout.map((item, index) => (
                <WorkoutCard
                  key={item.id}
                  item={item}
                  index={index}
                  onSelect={setActiveExercise}
                />
              ))}
            </div>
            <Button size="lg" className="mt-8 w-full" onClick={handleStart}>
              Start workout
            </Button>
          </div>
        )}

        {view === 'run' && currentExercise && (
          <div className="rounded-3xl border border-slate-700/70 bg-slate-900/60 p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    Now playing
                  </p>
                  <h2 className="mt-2 text-3xl font-semibold text-white">
                    {currentExercise.name}
                  </h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Exercise {runState.currentIndex + 1} of{' '}
                    {state.workout.length}
                  </p>
                </div>
                <div className="rounded-full border border-slate-700 bg-slate-900/70 px-4 py-2 text-xs text-slate-400">
                  {runState.phase === 'rest' ? 'Rest' : 'Work'}
                </div>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-[1fr,1fr]">
                <div className="rounded-3xl border border-slate-800 bg-black/60 p-3 md:col-span-2">
                  <div className="overflow-hidden rounded-2xl border border-slate-800 bg-black">
                    {currentExercise.fullVideoUrl ? (
                      <iframe
                        title={`${currentExercise.name} demo`}
                        src={getLoopingVideoUrl(currentExercise.fullVideoUrl)}
                        className="aspect-video w-full"
                        allow="autoplay; encrypted-media; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <img
                        src={currentExercise.fullVideoImageUrl}
                        alt={currentExercise.name}
                        className="aspect-video w-full object-cover"
                      />
                    )}
                  </div>
                </div>
                {runState.phase === 'rest' ? (
                  <div className="rounded-3xl bg-slate-800/60 p-6">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                      Rest timer
                    </p>
                    <p className="mt-4 text-4xl font-semibold text-white">
                      {formatSeconds(runState.restRemaining)}
                    </p>
                    <p className="mt-2 text-sm text-slate-400">
                      Get ready for the next move.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-3xl bg-slate-800/60 p-6">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                      Exercise timer
                    </p>
                    <p className="mt-4 text-4xl font-semibold text-white">
                      {formatSeconds(runState.exerciseRemaining)}
                    </p>
                    <p className="mt-2 text-sm text-slate-400">
                      {formatSeconds(currentExercise.durationSeconds)} total
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {runState.isPaused ? (
                  <>
                    <Button
                      tone="surface"
                      onClick={handleStop}
                      className="flex-1"
                    >
                      Stop workout
                    </Button>
                    <Button
                      tone="surface"
                      onClick={handleSkip}
                      className="flex-1"
                    >
                      Skip exercise
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={() =>
                        setRunState((prev) => ({ ...prev, isPaused: false }))
                      }
                    >
                      Continue
                    </Button>
                  </>
                ) : (
                  <Button
                    size="lg"
                    className="flex-1 text-lg"
                    onClick={() =>
                      setRunState((prev) => ({ ...prev, isPaused: true }))
                    }
                  >
                    Pause
                  </Button>
                )}
              </div>
          </div>
        )}

        {view === 'summary' && (
          <div className="rounded-3xl border border-slate-700/70 bg-slate-900/60 p-8">
              <h2 className="text-2xl font-semibold text-white">
                Session recap
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                {state.completed.length} exercises completed.
              </p>
            <div className="mt-6 flex flex-col gap-4">
              {state.completed.map((item, index) => (
                <WorkoutCard
                  key={item.id}
                  item={item}
                  index={index}
                  onSelect={setActiveExercise}
                />
              ))}
            </div>
            <div className="mt-8 flex flex-col gap-4">
              <Button onClick={() => setView('preview')}>Review workout</Button>
              <Button
                tone="surface"
                onClick={() => {
                  setView('create')
                  setStep(1)
                }}
              >
                Build a new one
              </Button>
            </div>
          </div>
        )}
      </div>
      {activeExercise && (
        <WorkoutOverlay
          exercise={activeExercise}
          onClose={() => setActiveExercise(null)}
        />
      )}
    </div>
  )
}

export default WorkoutApp
