import { createContext, useContext, useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import { fetchManagedDepartments, stopLiveStream as stopLiveStreamRequest } from '../services/api.js'
import { notifyAppDataChanged } from '../hooks/useAppDataRefresh.js'
import '../styles/live-stream-player.css'

const LiveStreamPlayerContext = createContext(null)

export function useLiveStreamPlayer() {
  const context = useContext(LiveStreamPlayerContext)
  if (!context) throw new Error('useLiveStreamPlayer must be used within LiveStreamPlayerProvider.')
  return context
}

export default function LiveStreamPlayerProvider({ children, onNavigate, accessToken, user }) {
  const [miniPlayer, setMiniPlayer] = useState(null)
  const [canStopStream, setCanStopStream] = useState(user?.role === 'admin')
  const [stopError, setStopError] = useState('')

  useEffect(() => {
    if (user?.role === 'admin') {
      setCanStopStream(true)
      return undefined
    }
    setCanStopStream(false)
    if (!accessToken || !['member', 'worker'].includes(user?.role)) return undefined
    const controller = new AbortController()
    fetchManagedDepartments(accessToken, { signal: controller.signal })
      .then((departments) => setCanStopStream(departments.some((department) =>
        department.position === 'head' && /\b(media|technical)\b/i.test(department.name || ''),
      )))
      .catch(() => {})
    return () => controller.abort()
  }, [accessToken, user?.id, user?.role])

  function minimizeStream(stream, returnPage) {
    if (!stream?.isLive || !stream.embedUrl) return
    setMiniPlayer({ stream, returnPage })
  }

  function restoreStream() {
    if (!miniPlayer) return
    const { returnPage } = miniPlayer
    setMiniPlayer(null)
    onNavigate(returnPage)
  }

  function isStreamMinimized(stream) {
    return Boolean(miniPlayer && stream?.streamUrl === miniPlayer.stream.streamUrl)
  }

  async function stopStream() {
    const stopped = await stopLiveStreamRequest(accessToken)
    setMiniPlayer(null)
    setStopError('')
    notifyAppDataChanged()
    return stopped
  }

  const context = { minimizeStream, isStreamMinimized, restoreStream, stopStream }

  return (
    <LiveStreamPlayerContext.Provider value={context}>
      {children}
      {miniPlayer && (
        <aside className="live-stream-mini-player" aria-label="Minimized live stream">
          <div className="live-stream-mini-header">
            <div className="live-stream-mini-title">
              <span><i /> LIVE</span>
              <strong>{miniPlayer.stream.title}</strong>
            </div>
              {canStopStream && (
                <button
                  className="live-stream-mini-stop"
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('Stop this live service for everyone?')) return
                    try {
                      await stopStream()
                    } catch (error) {
                      setStopError(error.message)
                    }
                  }}
                  aria-label="Stop live stream for everyone"
                  title="Stop live stream for everyone"
                >Stop</button>
              )}
            <button type="button" onClick={restoreStream} aria-label={`Return to ${miniPlayer.returnPage}`} title={`Return to ${miniPlayer.returnPage}`}>
              <Icon name="maximize" size={17} />
            </button>
            <button type="button" onClick={() => setMiniPlayer(null)} aria-label="Close live stream" title="Close live stream">
              <Icon name="close" size={17} />
            </button>
          </div>
          {stopError && <p className="live-stream-mini-error" role="alert">{stopError}</p>}
          <div className="live-stream-mini-frame">
            <iframe
              title={miniPlayer.stream.title}
              src={miniPlayer.stream.embedUrl}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </aside>
      )}
    </LiveStreamPlayerContext.Provider>
  )
}