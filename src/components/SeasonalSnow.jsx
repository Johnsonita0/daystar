import { useEffect, useState } from 'react'
import './seasonal-snow.css'

const FLAKE_COUNT = 48
const SNOW_COLORS = ['#2e86de', '#e63946', '#2a9d8f', '#f4b942', '#8e5de7', '#f06292']

function isChristmasSnowSeason(date) {
  const month = date.getMonth()
  return month === 11 || (month === 0 && date.getDate() === 1)
}

function getFlakeStyle(index) {
  const left = (index * 37 + 11) % 101
  const size = 5 + ((index * 13) % 8)
  const duration = 8 + ((index * 7) % 9)
  const delay = -((index * 11) % 17)
  const drift = -35 + ((index * 19) % 71)

  return {
    '--snow-left': `${left}%`,
    '--snow-size': `${size}px`,
    '--snow-duration': `${duration}s`,
    '--snow-delay': `${delay}s`,
    '--snow-drift': `${drift}px`,
    '--snow-color': SNOW_COLORS[index % SNOW_COLORS.length],
  }
}

export default function SeasonalSnow() {
  const [isActive, setIsActive] = useState(() => isChristmasSnowSeason(new Date()))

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
      {Array.from({ length: FLAKE_COUNT }, (_, index) => (
        <span className="seasonal-snow-flake" key={index} style={getFlakeStyle(index)} />
      ))}
    </div>
  )
}
