import { useEffect, useState } from 'react'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import { fetchLiveStream } from '../services/api.js'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import Icon from '../components/Icon.jsx'
import { useLiveStreamPlayer } from '../components/LiveStreamPlayer.jsx'
import '../styles/admin-management.css'

export default function LiveStreamPage() {
  const realtimeRefresh = useAppDataRefresh(['live_stream_settings'])
  const [stream, setStream] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)
  const { minimizeStream, isStreamMinimized, restoreStream } = useLiveStreamPlayer()
  useToastMessages([{ key: 'load-error', message: error }])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchLiveStream({ signal: controller.signal })
      .then(setStream)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [realtimeRefresh, reloadToken])

  return (
    <section className="published-content-page">
      <header className="admin-feature-header">
        <div><span className="eyebrow">WORSHIP WITH US</span><h1>Live service</h1><p>Join the Daystar family for worship online.</p></div>
        {stream?.isLive && <span className="admin-status-pill admin-status-active">Live now</span>}
      </header>
      {error && <button className="text-link" onClick={() => setReloadToken((value) => value + 1)} type="button">Retry checking for a live service</button>}
      {loading && <p className="dashboard-loading" role="status">Checking for a live service…</p>}
      {!loading && !error && !stream && (
        <IllustratedEmptyState
          icon="clock"
          title="We’re not live right now"
          description="Please check back during the next service."
        />
      )}
      {!loading && !error && stream && (
        <article className="published-content-card">
          <h2>{stream.title}</h2>
          {stream.embedUrl ? (
            isStreamMinimized(stream) ? (
              <p>Stream continues in the floating player. <button className="text-link" type="button" onClick={restoreStream}>Restore stream</button></p>
            ) : (
              <>
                <div className="admin-stream-frame"><iframe title={stream.title} src={stream.embedUrl} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
                <button className="button button-outline" type="button" onClick={() => minimizeStream(stream, 'Live Stream')}><Icon name="minimize" size={16} /> Minimize player</button>
              </>
            )
          ) : (
            <p>This service is hosted on {stream.platform}. Open the stream to watch live.</p>
          )}
          <a className="button button-primary" href={stream.streamUrl} target="_blank" rel="noopener noreferrer">Open {stream.platform}</a>
        </article>
      )}
    </section>
  )
}
