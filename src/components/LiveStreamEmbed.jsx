import { useEffect, useState } from 'react'
import { fetchLiveStream } from '../services/api.js'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import '../styles/live-stream-embed.css'

export default function LiveStreamEmbed({ variant }) {
  const realtimeRefresh = useAppDataRefresh(['live_stream_settings'])
  const [stream, setStream] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchLiveStream({ signal: controller.signal })
      .then(setStream)
      .catch((error) => {
        if (error.name !== 'AbortError') setStream(null)
      })
    return () => controller.abort()
  }, [realtimeRefresh])

  if (!stream?.isLive) return null

  return (
    <section className={`live-stream-embed is-${variant}`} aria-label="Live service">
      <div className="live-stream-embed-heading">
        <span className="live-stream-embed-status"><i /> LIVE NOW</span>
        <h2>{stream.title}</h2>
        <p>Join us online for worship.</p>
      </div>
      {stream.embedUrl ? (
        <div className="live-stream-embed-frame">
          <iframe
            title={stream.title}
            src={stream.embedUrl}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <p className="live-stream-embed-fallback">This {stream.platform} stream opens in a new tab.</p>
      )}
      <a href={stream.streamUrl} target="_blank" rel="noopener noreferrer">
        Open on {stream.platform}
      </a>
    </section>
  )
}