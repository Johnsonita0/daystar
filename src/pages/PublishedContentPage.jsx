import { useEffect, useState } from 'react'
import { fetchPublishedContent } from '../services/api.js'
import '../styles/admin-management.css'

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(new Date(value))
}

export default function PublishedContentPage({ contentType, title }) {
  const [posts, setPosts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)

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
  }, [contentType, reloadToken])

  return (
    <section className="published-content-page">
      <header className="admin-feature-header">
        <div><span className="eyebrow">DAYSTAR CONNECT</span><h1>{title}</h1><p>Resources and updates from RCCG Daystar Parish.</p></div>
      </header>
      {error && <div className="admin-message admin-message-error" role="alert">{error} <button className="text-link" onClick={() => setReloadToken((value) => value + 1)}>Try again</button></div>}
      {loading && <p className="dashboard-loading" role="status">Loading {title.toLowerCase()}…</p>}
      {!loading && !error && posts.length === 0 && <div className="admin-empty-state"><h2>Nothing published yet</h2><p>New {title.toLowerCase()} will appear here when the parish shares them.</p></div>}
      <div className="published-content-list">
        {posts.map((post) => (
          <article className="published-content-card" key={post.id}>
            <time>{formatDate(post.published_at)}</time>
            <h2>{post.title}</h2>
            {post.scripture_reference && <strong className="published-scripture">{post.scripture_reference}</strong>}
            <p>{post.body}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
