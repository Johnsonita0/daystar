import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import EmojiStickerPicker from '../components/EmojiStickerPicker.jsx'
import Icon from '../components/Icon.jsx'
import MessageContent from '../components/MessageContent.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import {
  createBirthdayComment,
  fetchBirthdayCommunity,
  fetchRealtimeConfig,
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
          <p><MessageContent content={comment.content} /></p>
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
  const [typingCount, setTypingCount] = useState(0)
  const [commentDockHeight, setCommentDockHeight] = useState(120)
  const draftRef = useRef(draft)
  const lastTypingActivityRef = useRef(Date.now())
  const typingSenderRef = useRef(null)
  const commentSentRef = useRef(null)
  const commentDockRef = useRef(null)
  const commentInputRef = useRef(null)
  const pendingDraftCaretRef = useRef(null)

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
    draftRef.current = draft
    typingSenderRef.current?.(Boolean(draft.trim()))
  }, [draft])

  useLayoutEffect(() => {
    const textarea = commentInputRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    const height = Math.min(textarea.scrollHeight, 128)
    textarea.style.height = `${height}px`
    textarea.style.overflowY = textarea.scrollHeight > height ? 'auto' : 'hidden'
    if (pendingDraftCaretRef.current !== null) {
      const caret = pendingDraftCaretRef.current
      pendingDraftCaretRef.current = null
      textarea.focus()
      textarea.setSelectionRange(caret, caret)
    }
  }, [draft])

  useEffect(() => {
    const dock = commentDockRef.current
    if (!dock) return undefined

    const updateHeight = () => setCommentDockHeight(Math.ceil(dock.getBoundingClientRect().height))
    updateHeight()
    if (typeof ResizeObserver === 'undefined') return undefined

    const observer = new ResizeObserver(updateHeight)
    observer.observe(dock)
    return () => observer.disconnect()
  }, [community?.celebrant?.id])

  useEffect(() => {
    const controller = new AbortController()
    const clientId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`
    const typingUsers = new Map()
    let active = true
    let subscribed = false
    let realtimeClient
    let channel
    let localTyping = false
    let lastTypingSentAt = 0

    const sendBroadcast = (event, payload) => {
      if (!channel || !subscribed) return
      channel.send({ type: 'broadcast', event, payload }).then((status) => {
        if (status !== 'ok') console.warn(`Birthday discussion ${event} update was not sent:`, status)
      }).catch((error) => {
        console.warn(`Birthday discussion ${event} update failed:`, error)
      })
    }

    const sendTyping = (isTyping) => {
      if (!active || !subscribed) return
      const currentTime = Date.now()
      if (localTyping === isTyping && (!isTyping || currentTime - lastTypingSentAt < 2500)) return
      localTyping = isTyping
      lastTypingSentAt = currentTime
      sendBroadcast('typing', { clientId, isTyping })
    }

    typingSenderRef.current = sendTyping
    commentSentRef.current = () => sendBroadcast('comment_sent', { clientId })

    const refreshTypingState = window.setInterval(() => {
      const expiredBefore = Date.now() - 6500
      let changed = false
      for (const [typingClientId, lastActivity] of typingUsers) {
        if (lastActivity < expiredBefore) {
          typingUsers.delete(typingClientId)
          changed = true
        }
      }
      if (changed) setTypingCount(typingUsers.size)

      const stillActive = draftRef.current.trim()
        && Date.now() - lastTypingActivityRef.current <= 5000
      sendTyping(Boolean(stillActive))
    }, 2500)

    fetchRealtimeConfig({ signal: controller.signal })
      .then(async ({ url, anonKey }) => {
        if (!active) return
        const { createClient } = await import('@supabase/supabase-js')
        if (!active) return
        realtimeClient = createClient(url, anonKey)
        channel = realtimeClient
          .channel(`birthday-discussion-${celebrantId}`, {
            config: { private: false, broadcast: { self: false } },
          })
          .on('broadcast', { event: 'typing' }, ({ payload }) => {
            if (!active || payload?.clientId === clientId || typeof payload?.clientId !== 'string') return
            if (payload.isTyping === true) typingUsers.set(payload.clientId, Date.now())
            else typingUsers.delete(payload.clientId)
            setTypingCount(typingUsers.size)
          })
          .on('broadcast', { event: 'comment_sent' }, ({ payload }) => {
            if (active && payload?.clientId !== clientId) {
              setReloadToken((token) => token + 1)
            }
          })
          .subscribe((status) => {
            subscribed = status === 'SUBSCRIBED'
            if (subscribed) sendTyping(Boolean(draftRef.current.trim()))
          })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('Birthday discussion live updates could not be configured:', error)
        }
      })

    return () => {
      sendTyping(false)
      active = false
      window.clearInterval(refreshTypingState)
      controller.abort()
      typingSenderRef.current = null
      commentSentRef.current = null
      if (channel && realtimeClient) realtimeClient.removeChannel(channel)
    }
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
      typingSenderRef.current?.(false)
      commentSentRef.current?.()
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  function insertDraftText(text) {
    const input = commentInputRef.current
    const start = input?.selectionStart ?? draft.length
    const end = input?.selectionEnd ?? draft.length
    const updatedDraft = `${draft.slice(0, start)}${text}${draft.slice(end)}`
    if (updatedDraft.length > 2000) return
    pendingDraftCaretRef.current = start + text.length
    setDraft(updatedDraft)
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
    return <p className="birthday-community-loading dashboard-loading" role="status">Opening the birthday celebration…</p>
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

        <div className="birthday-comment-dock" ref={commentDockRef}>
          {typingCount > 0 && (
            <p className="birthday-typing-indicator" role="status" aria-live="polite">
              {typingCount === 1 ? '1 person is commenting…' : `${typingCount} people are commenting…`}
            </p>
          )}
          <form className="birthday-comment-form" onSubmit={handleSubmit}>
            <Avatar person={user} />
            <div className="birthday-comment-compose">
              {replyingTo && (
                <div className="birthday-replying-to">
                  Replying to <strong>{replyingTo.author?.displayName || 'Daystar member'}</strong>
                  <button type="button" aria-label="Cancel reply" onClick={() => setReplyingTo(null)}>×</button>
                </div>
              )}
              <div className="birthday-comment-input-row">
                <textarea
                  ref={commentInputRef}
                  value={draft}
                  maxLength={2000}
                  onChange={(event) => {
                    lastTypingActivityRef.current = Date.now()
                    setDraft(event.target.value)
                  }}
                  placeholder={replyingTo ? 'Write a reply…' : `Wish ${community.celebrant.displayName} a happy birthday…`}
                  aria-label={replyingTo ? 'Write a reply' : 'Write a birthday comment'}
                  required
                />
                <EmojiStickerPicker onSelect={insertDraftText} />
              </div>
              <div className="birthday-comment-form-footer">
                <span>{draft.length}/2000</span>
                <button className="button button-primary" type="submit" disabled={!draft.trim() || submitting}>
                  {submitting ? 'Sending…' : replyingTo ? 'Send reply' : 'Send'}
                </button>
              </div>
            </div>
          </form>
        </div>
        <div
          className="birthday-comment-composer-spacer"
          aria-hidden="true"
          style={{ height: `${commentDockHeight}px` }}
        />
      </section>
    </div>
  )
}
