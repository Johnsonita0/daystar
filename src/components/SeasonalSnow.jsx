import { useEffect, useMemo, useState } from 'react'
import './seasonal-snow.css'

const FLAKE_COUNT = 72
const FLAKE_COLORS = ['#ef4444', '#facc15', '#3b82f6']

function isChristmasSnowSeason(date) {
  const month = date.getMonth()
  return month === 11 || (month === 0 && date.getDate() === 1)
}

function getFlakeStyle() {
  const duration = 9 + Math.random() * 14
  const drift = -90 + Math.random() * 180
  const sway = 12 + Math.random() * 28
  const isColored = Math.random() < 0.17
  const color = isColored
    ? FLAKE_COLORS[Math.floor(Math.random() * FLAKE_COLORS.length)]
    : '#fff'

  return {
    '--snow-left': `${Math.random() * 100}%`,
    '--snow-size': `${isColored ? 7 + Math.random() * 7 : 4 + Math.random() * 8}px`,
    '--snow-color': color,
    '--snow-duration': `${duration}s`,
    '--snow-delay': `${-Math.random() * duration}s`,
    '--snow-drift': `${drift}px`,
    '--snow-drift-mid': `${drift * 0.25 + sway}px`,
    '--snow-drift-late': `${drift * 0.7 - sway}px`,
    '--snow-opacity': `${isColored ? 0.9 + Math.random() * 0.1 : 0.45 + Math.random() * 0.5}`,
  }
}

export default function SeasonalSnow() {
  const [isActive, setIsActive] = useState(() => isChristmasSnowSeason(new Date()))
  const flakes = useMemo(
    () => Array.from({ length: FLAKE_COUNT }, (_, index) => ({ id: index, style: getFlakeStyle() })),
    [],
  )

  useEffect(() => {
    let timeout

    function updateSeason() {
      const now = new Date()
      setIsActive(isChristmasSnowSeason(now))

      const nextMidnight = new Date(now)
      nextMidnight.setHours(24, 0, 0, 50)
      timeout = window.setTimeout(updateSeason, nextMidnight.getTime() - now.getTime())
    }

    updateSeason()
    return () => window.clearTimeout(timeout)
  }, [])

  if (!isActive) return null

  return (
    <div className="seasonal-snow" aria-hidden="true">
      {flakes.map(({ id, style }) => (
        <svg
          className="seasonal-snow-flake"
          key={id}
          style={style}
          viewBox="0 0 100 100"
          focusable="false"
        >
          <path d="M50 7v86M13 28l74 44M13 72l74-44M42 20l8-8 8 8M42 80l8 8 8-8M21 37l-1-11 11 1M69 73l11 1 1-11M21 63l-1 11 11-1M69 27l11-1 1 11M50 29l-7 7M50 29l7 7M50 71l-7-7M50 71l7-7" />
        </svg>
      ))}
    </div>
  )
}
