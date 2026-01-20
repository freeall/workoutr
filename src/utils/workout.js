import exercises from '../../data/exercises.json'

export const REST_TIME = 15

const pickRandom = (items) => items[Math.floor(Math.random() * items.length)]

const withUniqueFallback = (items, fallback) =>
  items.length ? items : fallback

export const generateWorkout = ({
  equipment = [],
  muscles = [],
  lengthMinutes = 20,
}) => {
  const targetSeconds = Math.max(5, lengthMinutes) * 60
  const filtered = exercises.filter((exercise) => {
    const equipmentMatch = exercise.equipment.some((item) =>
      equipment.includes(item),
    )
    const muscleMatch =
      (exercise.primaryMuscle && muscles.includes(exercise.primaryMuscle)) ||
      (exercise.secondaryMuscles || []).some((item) => muscles.includes(item))
    return equipmentMatch && muscleMatch
  })

  const fallback = exercises.filter((exercise) =>
    exercise.equipment.some((item) => equipment.includes(item)),
  )

  const source = withUniqueFallback(
    filtered,
    fallback.length ? fallback : exercises,
  )
  const workout = []
  let totalSeconds = 0
  let safety = 0

  while (totalSeconds < targetSeconds && safety < 60) {
    const exercise = pickRandom(source)
    const reps = Math.floor(6 + Math.random() * 12)
    const exerciseSeconds = reps * exercise.repetitionTime

    workout.push({
      id: `${exercise.id}-${Date.now()}-${safety}`,
      exerciseId: exercise.id,
      name: exercise.name,
      description: exercise.description,
      introduction: exercise.introduction,
      slug: exercise.slug,
      type: exercise.type,
      mechanicsType: exercise.mechanicsType,
      reps,
      repetitionTime: exercise.repetitionTime,
      primaryMuscle: exercise.primaryMuscle,
      secondaryMuscles: exercise.secondaryMuscles,
      equipment: exercise.equipment,
      fullVideoImageUrl: exercise.fullVideoImageUrl,
      fullVideoUrl: exercise.fullVideoUrl,
      totalTime: exerciseSeconds,
    })

    totalSeconds += exerciseSeconds + REST_TIME
    safety += 1
  }

  return {
    workout,
    totalSeconds,
  }
}

export const formatSeconds = (seconds) => {
  const safe = Math.max(0, seconds)
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
