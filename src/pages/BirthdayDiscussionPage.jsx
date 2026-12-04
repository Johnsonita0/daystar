import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import {
  createBirthdayComment,
  fetchBirthdayCommunity,
  updateBirthdayCommentReaction,
  updateBirthdayPostReaction,
} from '../services/api.js'
import {
  birthdayReactionOptions,
  formatBirthdayTimestamp,
} from '../utils/birthdayCommunity.js'
import '../styles/birthday-community.css'

function Avatar({ person, className = '' }) {
  const name = person?.displayName || 'Daystar member'
  return (
    <span className={`birthday-community-avatar ${className}`}>
      {person?.photoUrl || person?.avatarUrl
        ? <img src={person.photoUrl || person.avatarUrl} alt="" />
        : name.charAt(0).toUpperCase()}
    </span>
  )
}

function ReactionButtons({ summary, onReact, disabled, label }) {
  return (
    <div className="birthday-reaction-row" role="group" aria-label={label}>
      {birthdayReactionOptions.map((option) => (
        <button
          className={`birthday-reaction-button${summary.myReaction === option.value ? ' is-selected' : ''}`}
          key={option.value}
          type="button"
          aria-label={`${option.label}${summary.counts[option.value] ? `, ${summary.counts[option.value]}` : ''}`}
          aria-pressed={summary.myReaction === option.value}
          disabled={disabled}
          onClick={() => onReact(summary.myReaction === option.value ? null : option.value)}
        >
          <span aria-hidden="true">{option.emoji}</span>
          {summary.counts[option.value] > 0 && <span>{summary.counts[option.value]}</span>}
        </button>
      ))}
    </div>
  )
}

function Comment({ comment, now, onReply, onReact, disabled }) {
  return (
    <article className="birthday-comment">
      <Avatar person={comment.author} />
      <div className="birthday-comment-main">
        <div className="birthday-comment-bubble">
          <strong>{comment.author?.displayName || 'Daystar member'}</strong>
          <p>{comment.content}</p>
        </div>
        <div className="birthday-comment-actions">
          <time dateTime={comment.createdAt}>{formatBirthdayTimestamp(comment.createdAt, now)}</time>
          <ReactionButtons
            summary={comment.reactions}
            onReact={(reaction) => onReact(comment.id, reaction)}
            disabled={disabled}
            label={`Reactions to ${comment.author?.displayName || 'this comment'}’s comment`}
          />
          {!comment.parentCommentId && (
            <button className="birthday-reply-button" type="button" onClick={() => onReply(comment)}>
              Reply
            </button>
          )}
        </div>
        {comment.replies.length > 0 && (
          <div className="birthday-replies">
            {comment.replies.map((reply) => (
              <Comment
                key={reply.id}
                comment={reply}
                now={now}
                onReply={onReply}
                onReact={onReact}
                disabled={disabled}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  )
}

export default function BirthdayDiscussionPage({
  celebrantId,
  accessToken,
  user,
  onBack,
}) {
  const realtimeRefresh = useAppDataRefresh([
    'birthday_comments',
    'birthday_post_reactions',
    'birthday_comment_reactions',
    'user_profiles',
  ])
  const [community, setCommunity] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [draft, setDraft] = useState('')
  const [replyingTo, setReplyingTo] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [reactionBusy, setReactionBusy] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    setReplyingTo(null)
    setDraft('')
    setActionError('')
  }, [celebrantId])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchBirthdayCommunity(celebrantId, accessToken, { signal: controller.signal })
      .then(setCommunity)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, celebrantId, realtimeRefresh, reloadToken])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!draft.trim() || submitting) return
    setSubmitting(true)
    setActionError('')
    try {
      await createBirthdayComment(
        celebrantId,
        draft,
        replyingTo?.id || null,
        accessToken,
      )
      setDraft('')
      setReplyingTo(null)
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handlePostReaction(reaction) {
    if (reactionBusy) return
    setReactionBusy(true)
    setActionError('')
    try {
      await updateBirthdayPostReaction(celebrantId, reaction, accessToken)
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setReactionBusy(false)
    }
  }

  async function handleCommentReaction(commentId, reaction) {
    if (reactionBusy) return
    setReactionBusy(true)
    setActionError('')
    try {
      await updateBirthdayCommentReaction(celebrantId, commentId, reaction, accessToken)
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setReactionBusy(false)
    }
  }

  function startReply(comment) {
    setReplyingTo(replyingTo?.id === comment.id ? null : comment)
    setDraft('')
    setActionError('')
  }

  if (loading && !community) {
    return <p className="birthday-community-loading" role="status">Opening the birthday celebration…</p>
  }

  if (loadError && !community) {
    return (
      <section className="birthday-community-error">
        <button className="birthday-back-button" type="button" onClick={onBack}>
          <Icon name="chevron" size={16} /> Back to workspace
        </button>
        <h1>Birthday discussion unavailable</h1>
        <p>{loadError}</p>
        <button className="button button-primary" type="button" onClick={() => setReloadToken((token) => token + 1)}>
          Try again
        </button>
      </section>
    )
  }

  if (!community) return null

  return (
    <div className="birthday-community-page">
      <button className="birthday-back-button" type="button" onClick={onBack}>
        <Icon name="chevron" size={16} /> Back to workspace
      </button>

      <section className="birthday-post-card">
        <div className="birthday-post-heading">
          <Avatar person={community.celebrant} className="birthday-post-avatar" />
          <div>
            <span className="eyebrow">DAYSTAR CHURCH FAMILY</span>
            <h1>{community.celebrant.displayName}’s birthday</h1>
            <p>Share a blessing, memory, or birthday wish.</p>
          </div>
        </div>
        <ReactionButtons
          summary={community.postReactions}
          onReact={handlePostReaction}
          disabled={reactionBusy}
          label="Reactions to this birthday celebration"
        />
      </section>

      <section className="birthday-discussion-card" aria-labelledby="birthday-comments-title">
        <header className="birthday-discussion-heading">
          <div>
            <span className="eyebrow">CELEBRANT’S DISCUSSION</span>
            <h2 id="birthday-comments-title">Birthday wishes</h2>
          </div>
          <span className="birthday-comment-count">
            {community.comments.reduce((total, comment) => total + 1 + comment.replies.length, 0)} comments
          </span>
        </header>
        <p className="birthday-visibility-note">
          {community.celebrant.displayName} and signed-in parish members, workers, and admins can see this conversation.
        </p>

        <form className="birthday-comment-form" onSubmit={handleSubmit}>
          <Avatar person={user} />
          <div className="birthday-comment-compose">
            {replyingTo && (
              <div className="birthday-replying-to">
                Replying to <strong>{replyingTo.author?.displayName || 'Daystar member'}</strong>
                <button type="button" aria-label="Cancel reply" onClick={() => setReplyingTo(null)}>×</button>
              </div>
            )}
            <textarea
              value={draft}
              maxLength={2000}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={replyingTo ? 'Write a reply…' : `Wish ${community.celebrant.displayName} a happy birthday…`}
              aria-label={replyingTo ? 'Write a reply' : 'Write a birthday comment'}
              required
            />
            <div className="birthday-comment-form-footer">
              <span>{draft.length}/2000</span>
              <button className="button button-primary" type="submit" disabled={!draft.trim() || submitting}>
                {submitting ? 'Posting…' : replyingTo ? 'Reply' : 'Comment'}
              </button>
            </div>
          </div>
        </form>

        {actionError && <p className="birthday-action-error" role="alert">{actionError}</p>}
        {loadError && community && <p className="birthday-action-error" role="alert">{loadError}</p>}

        {community.commentsTruncated && (
          <p className="birthday-visibility-note">Showing the 200 most recent comments and replies.</p>
        )}

        {community.comments.length ? (
          <div className="birthday-comment-list">
            {community.comments.map((comment) => (
              <Comment
                key={comment.id}
                comment={comment}
                now={now}
                onReply={startReply}
                onReact={handleCommentReaction}
                disabled={reactionBusy}
              />
            ))}
          </div>
        ) : (
          <p className="birthday-first-comment">Be the first to share a birthday wish.</p>
        )}
      </section>
    </div>
  )
}
