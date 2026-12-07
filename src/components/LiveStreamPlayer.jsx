import { createContext, useContext, useState } from 'react'
import Icon from './Icon.jsx'
import '../styles/live-stream-player.css'

const LiveStreamPlayerContext = createContext(null)

export function useLiveStreamPlayer() {
  const context = useContext(LiveStreamPlayerContext)
  if (!context) throw new Error('useLiveStreamPlayer must be used within LiveStreamPlayerProvider.')
  return context
}

export default function LiveStreamPlayerProvider({ children, onNavigate }) {
  const [miniPlayer, setMiniPlayer] = useState(null)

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

  const context = { minimizeStream, isStreamMinimized, restoreStream }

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
            <button type="button" onClick={restoreStream} aria-label={`Return to ${miniPlayer.returnPage}`} title={`Return to ${miniPlayer.returnPage}`}>
              <Icon name="maximize" size={17} />
            </button>
            <button type="button" onClick={() => setMiniPlayer(null)} aria-label="Close live stream" title="Close live stream">
              <Icon name="close" size={17} />
            </button>
          </div>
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