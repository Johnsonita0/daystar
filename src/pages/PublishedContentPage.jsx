import { useEffect, useState } from 'react'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import { fetchPublishedContent } from '../services/api.js'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import { withCulturalCarolAnnouncement } from '../data/featuredAnnouncement.js'
import '../styles/admin-management.css'

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(new Date(value))
}

export default function PublishedContentPage({ contentType, title }) {
  const realtimeRefresh = useAppDataRefresh(['parish_content'])
  const [posts, setPosts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([{ key: 'load-error', message: error }])
  const visiblePosts = contentType === 'announcement'
    ? withCulturalCarolAnnouncement(posts)
    : posts

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchPublishedContent(contentType, { signal: controller.signal })
      .then(setPosts)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [contentType, realtimeRefresh, reloadToken])

  return (
    <section className="published-content-page">
      <header className="admin-feature-header">
        <div><span className="eyebrow">DAYSTAR CONNECT</span><h1>{title}</h1><p>Resources and updates from RCCG Daystar Parish.</p></div>
      </header>
      {error && <button className="text-link" onClick={() => setReloadToken((value) => value + 1)} type="button">Retry loading {title.toLowerCase()}</button>}
      {loading && <p className="dashboard-loading" role="status">Loading {title.toLowerCase()}…</p>}
      {!loading && !error && visiblePosts.length === 0 && (
        <IllustratedEmptyState
          icon={contentType === 'sermon' ? 'bible' : 'events'}
          title="Nothing published yet"
          description={`New ${title.toLowerCase()} will appear here when the parish shares them.`}
        />
      )}
      <div className="published-content-list">
        {visiblePosts.map((post) => (
          <article className="published-content-card" key={post.id}>
            <time>{formatDate(post.published_at)}</time>
            <h2>{post.title}</h2>
            {post.scripture_reference && <strong className="published-scripture">{post.scripture_reference}</strong>}
            <p>{post.body}</p>
            {post.media_type === 'image' && post.media_url && (
              <img
                className="published-content-image"
                src={post.media_url}
                alt={`Announcement image for ${post.title}`}
                loading="lazy"
              />
            )}
            {post.media_type && post.media_type !== 'image' && post.media_source === 'supabase' && (
              <div className="published-sermon-media">
                {post.media_type === 'audio' ? (
                  <audio controls preload="metadata" src={post.media_url}>
                    Your browser does not support audio playback.
                  </audio>
                ) : (
                  <video controls preload="metadata" playsInline src={post.media_url}>
                    Your browser does not support video playback.
                  </video>
                )}
              </div>
            )}
            {post.media_type && post.media_source === 'google_drive' && post.media_embed_url && (
              <div className="published-sermon-embed">
                <iframe
                  src={post.media_embed_url}
                  title={`${post.title} ${post.media_type} player`}
                  allow="autoplay"
                  allowFullScreen
                  loading="lazy"
                />
              </div>
            )}
            {post.media_download_url && (
              <a className="button button-outline published-media-download" href={post.media_download_url}>
                Download {post.media_type || 'sermon'}
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
