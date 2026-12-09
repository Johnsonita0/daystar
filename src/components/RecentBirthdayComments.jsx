import { useEffect, useState } from 'react'
import MessageContent from './MessageContent.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import { fetchRecentBirthdayComments } from '../services/api.js'
import { formatBirthdayTimestamp } from '../utils/birthdayCommunity.js'
import '../styles/birthday-community.css'

function Avatar({ person }) {
  const name = person?.displayName || 'Daystar member'
  return (
    <span className="birthday-community-avatar">
      {person?.photoUrl || person?.avatarUrl
        ? <img src={person.photoUrl || person.avatarUrl} alt="" />
        : name.charAt(0).toUpperCase()}
    </span>
  )
}

export default function RecentBirthdayComments({ accessToken, onOpenCelebrant, maxAgeDays }) {
  const realtimeRefresh = useAppDataRefresh([
    'birthday_comments',
    'birthday_post_reactions',
    'birthday_comment_reactions',
    'user_profiles',
  ])
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchRecentBirthdayComments(accessToken, { signal: controller.signal })
      .then(setComments)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  const visibleComments = maxAgeDays
    ? comments.filter((comment) => {
      const createdAt = Date.parse(comment.createdAt)
      const age = now - createdAt
      return Number.isFinite(createdAt) && age >= 0 && age < maxAgeDays * 86400000
    })
    : comments

  if (maxAgeDays && !loading && !error && visibleComments.length === 0) return null

  return (
    <section className="birthday-recent" aria-labelledby="birthday-recent-title">
      <header className="birthday-recent-heading">
        <div>
          <span className="eyebrow">CHURCH FAMILY CONVERSATION</span>
          <h2 id="birthday-recent-title">Recent birthday comments</h2>
        </div>
        {error && (
          <button
            type="button"
            className="text-link"
            onClick={() => setReloadToken((token) => token + 1)}
          >
            Try again
          </button>
        )}
      </header>

      {loading ? (
        <p className="birthday-recent-status dashboard-loading" role="status">Loading recent birthday comments…</p>
      ) : error ? (
        <p className="birthday-recent-status" role="alert">Comments are temporarily unavailable.</p>
      ) : visibleComments.length === 0 ? (
        <p className="birthday-recent-status">Birthday wishes will appear here when someone starts a conversation.</p>
      ) : (
        <div className="birthday-recent-list">
          {visibleComments.map((comment) => (
            <button
              className="birthday-recent-item"
              type="button"
              key={comment.id}
              onClick={() => onOpenCelebrant(comment.celebrantId)}
            >
              <Avatar person={comment.author} />
              <span className="birthday-recent-copy">
                <span className="birthday-recent-meta">
                  <strong>{comment.author?.displayName || 'Daystar member'}</strong>
                  <time dateTime={comment.createdAt}>{formatBirthdayTimestamp(comment.createdAt, now)}</time>
                </span>
                <span className="birthday-recent-message"><MessageContent content={comment.content} /></span>
                <span className="birthday-recent-celebrant">
                  Birthday wishes for <strong>{comment.celebrant?.displayName || 'a church family member'}</strong>
                  {comment.reactions.total > 0 && ` · ${comment.reactions.total} reaction${comment.reactions.total === 1 ? '' : 's'}`}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
