import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import IllustratedEmptyState from './IllustratedEmptyState.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import { fetchTodayBirthdayCelebrants, fetchUpcomingBirthdayCelebrants } from '../services/api.js'
import '../styles/birthday-celebrations.css'

const celebrationMessages = [
  (name) => `Today we celebrate ${name}. May your year ahead be filled with joy, purpose, and abundant blessings!`,
  (name) => `Happy birthday, ${name}! May this new chapter bring you peace, laughter, and wonderful opportunities.`,
  (name) => `The Daystar family celebrates ${name} today. May you continue to shine and grow in grace.`,
  (name) => `Here’s to ${name}! May the year ahead overflow with love, hope, and beautiful moments.`,
]

function getDayMonthLabel(dayMonth) {
  const [month, day] = typeof dayMonth === 'string' ? dayMonth.split('-').map(Number) : []
  if (!month || !day || month > 12 || day > 31) return ''
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2000, month - 1, day, 12)))
}

function getTagline(celebrant) {
  const messageIndex = [...celebrant.id].reduce((total, character) => total + character.charCodeAt(0), 0)
    % celebrationMessages.length
  return celebrationMessages[messageIndex](celebrant.displayName)
}

export default function TodayBirthdayCelebrations({ accessToken, onOpenCelebrant, communityMode = false }) {
  const realtimeRefresh = useAppDataRefresh(['user_profiles'])
  const [celebrants, setCelebrants] = useState([])
  const [upcomingCelebrants, setUpcomingCelebrants] = useState([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    Promise.all([
      fetchTodayBirthdayCelebrants(accessToken, { signal: controller.signal }),
      fetchUpcomingBirthdayCelebrants(accessToken, { signal: controller.signal }),
    ])
      .then(([today, upcoming]) => {
        setCelebrants(today)
        setUpcomingCelebrants(upcoming)
        setActiveIndex(0)
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError('Birthday celebrations are temporarily unavailable.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  useEffect(() => {
    if (celebrants.length < 2) return undefined
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % celebrants.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [celebrants.length])

  function showCelebrant(index) {
    setActiveIndex((index + celebrants.length) % celebrants.length)
  }

  return (
    <section className="birthday-celebrations" aria-labelledby="birthday-celebrations-title">
      <header className="birthday-celebrations-heading">
        <div>
          <span className="eyebrow">CELEBRATING OUR CHURCH FAMILY</span>
          <h2 id="birthday-celebrations-title">Birthdays today</h2>
        </div>
        {celebrants.length > 1 && <span className="birthday-celebrations-count">{celebrants.length} celebrants</span>}
      </header>

      {loading ? (
        <p className="birthday-celebrations-status dashboard-loading" role="status">Finding today’s celebrants…</p>
      ) : error ? (
        <div className="birthday-celebrations-error" role="alert">
          <p>{error}</p>
          <button type="button" className="text-link" onClick={() => setReloadToken((token) => token + 1)}>Try again</button>
        </div>
      ) : celebrants.length === 0 ? (
        <IllustratedEmptyState
          icon="events"
          title="No birthdays to celebrate today"
          description="We’ll celebrate with our church family when their special day arrives."
        />
      ) : (
        <div className="birthday-celebration-carousel" aria-roledescription="carousel" aria-label="Today’s birthday celebrations">
          {celebrants.length > 1 && (
            <button
              className="birthday-carousel-arrow birthday-carousel-previous"
              type="button"
              aria-label="Previous birthday celebrant"
              onClick={() => showCelebrant(activeIndex - 1)}
            >
              ‹
            </button>
          )}
          {celebrants.map((celebrant, index) => (
            <article
              key={celebrant.id}
              className={`birthday-celebrant-card${index === activeIndex ? ' is-active' : ''}`}
              aria-hidden={index !== activeIndex}
            >
              <div className="birthday-celebrant-photo">
                {celebrant.photoUrl
                  ? <img src={celebrant.photoUrl} alt={`${celebrant.displayName} celebrating their birthday`} />
                  : <span aria-hidden="true">{celebrant.displayName?.[0]?.toUpperCase() || 'D'}</span>}
              </div>
              <div className="birthday-celebrant-copy">
                <span className="birthday-celebrant-date">{getDayMonthLabel(celebrant.dayMonth)}</span>
                <h3>{celebrant.displayName}</h3>
                <p>{getTagline(celebrant)}</p>
                {onOpenCelebrant && (
                  <button
                    className="birthday-discussion-link"
                    type="button"
                    onClick={() => onOpenCelebrant(celebrant.id)}
                  >
                    {communityMode ? 'View birthdays in Community' : 'Send birthday wishes'} <Icon name="chevron" size={14} />
                  </button>
                )}
              </div>
              <span className="birthday-celebration-spark" aria-hidden="true">✦</span>
            </article>
          ))}
          {celebrants.length > 1 && (
            <>
              <button
                className="birthday-carousel-arrow birthday-carousel-next"
                type="button"
                aria-label="Next birthday celebrant"
                onClick={() => showCelebrant(activeIndex + 1)}
              >
                ›
              </button>
              <div className="birthday-carousel-dots" aria-label="Choose a celebrant">
                {celebrants.map((celebrant, index) => (
                  <button
                    key={celebrant.id}
                    className={index === activeIndex ? 'is-active' : ''}
                    type="button"
                    aria-label={`Show ${celebrant.displayName}`}
                    aria-current={index === activeIndex ? 'true' : undefined}
                    onClick={() => showCelebrant(index)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {upcomingCelebrants.length > 0 && (
        <div className="birthday-upcoming">
          <div className="birthday-upcoming-heading">
            <h3>Upcoming birthdays</h3>
            <span>Next 3 days</span>
          </div>
          <div className="birthday-upcoming-list">
            {upcomingCelebrants.map((celebrant) => (
              <article className="birthday-upcoming-card" key={`${celebrant.id}-${celebrant.daysUntil}`}>
                <div className="birthday-upcoming-photo">
                  {celebrant.photoUrl
                    ? <img src={celebrant.photoUrl} alt="" />
                    : <span aria-hidden="true">{celebrant.displayName?.[0]?.toUpperCase() || 'D'}</span>}
                </div>
                <div>
                  <h4>{celebrant.displayName}</h4>
                  <p>{getDayMonthLabel(celebrant.dayMonth)} · {celebrant.daysUntil === 1 ? 'Tomorrow' : `In ${celebrant.daysUntil} days`}</p>
                </div>
                {onOpenCelebrant && (
                  <button type="button" onClick={() => onOpenCelebrant(celebrant.id)} aria-label={`Open ${celebrant.displayName} birthday discussion`}>
                    <Icon name="chevron" size={14} />
                  </button>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
