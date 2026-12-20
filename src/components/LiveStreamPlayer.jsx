import { createContext, useContext, useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import StopStreamDialog from './StopStreamDialog.jsx'
import { fetchManagedDepartments, stopLiveStream as stopLiveStreamRequest } from '../services/api.js'
import { notifyAppDataChanged } from '../hooks/useAppDataRefresh.js'
import { isAdminRole } from '../utils/roles.js'
import '../styles/live-stream-player.css'

const LiveStreamPlayerContext = createContext(null)

function clampPlayerPosition(element, left, top) {
  if (!element) return { left, top }
  const { width, height } = element.getBoundingClientRect()
  const margin = 8
  return {
    left: Math.max(margin, Math.min(left, window.innerWidth - width - margin)),
    top: Math.max(margin, Math.min(top, window.innerHeight - height - margin)),
  }
}

export function useLiveStreamPlayer() {
  const context = useContext(LiveStreamPlayerContext)
  if (!context) throw new Error('useLiveStreamPlayer must be used within LiveStreamPlayerProvider.')
  return context
}

export default function LiveStreamPlayerProvider({ children, onNavigate, accessToken, user }) {
  const [miniPlayer, setMiniPlayer] = useState(null)
  const [miniPlayerPosition, setMiniPlayerPosition] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [canStopStream, setCanStopStream] = useState(isAdminRole(user?.role))
  const [stopError, setStopError] = useState('')
  const [stopConfirmationOpen, setStopConfirmationOpen] = useState(false)
  const [stoppingStream, setStoppingStream] = useState(false)
  const miniPlayerRef = useRef(null)
  const dragStart = useRef(null)

  useEffect(() => {
    if (isAdminRole(user?.role)) {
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

  useEffect(() => {
    function keepPlayerInViewport() {
      setMiniPlayerPosition((position) => position
        ? clampPlayerPosition(miniPlayerRef.current, position.left, position.top)
        : null)
    }
    window.addEventListener('resize', keepPlayerInViewport)
    return () => window.removeEventListener('resize', keepPlayerInViewport)
  }, [])

  function minimizeStream(stream, returnPage) {
    if (!stream?.isLive || !stream.embedUrl) return
    setMiniPlayerPosition(null)
    setMiniPlayer({ stream, returnPage })
  }

  function startDragging(event) {
    if (event.button !== 0 || event.target.closest?.('button')) return
    const bounds = miniPlayerRef.current?.getBoundingClientRect()
    if (!bounds) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: bounds.left,
      top: bounds.top,
    }
    setMiniPlayerPosition(clampPlayerPosition(miniPlayerRef.current, bounds.left, bounds.top))
    setIsDragging(true)
  }

  function dragPlayer(event) {
    if (dragStart.current?.pointerId !== event.pointerId) return
    const start = dragStart.current
    setMiniPlayerPosition(clampPlayerPosition(
      miniPlayerRef.current,
      start.left + event.clientX - start.x,
      start.top + event.clientY - start.y,
    ))
  }

  function stopDragging(event) {
    if (dragStart.current?.pointerId !== event.pointerId) return
    dragStart.current = null
    setIsDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function movePlayerWithKeyboard(event) {
    if (event.target.closest?.('button')) return
    const movement = {
      ArrowUp: [0, -24],
      ArrowDown: [0, 24],
      ArrowLeft: [-24, 0],
      ArrowRight: [24, 0],
    }[event.key]
    if (!movement) return
    event.preventDefault()
    const bounds = miniPlayerRef.current?.getBoundingClientRect()
    if (!bounds) return
    const left = miniPlayerPosition?.left ?? bounds.left
    const top = miniPlayerPosition?.top ?? bounds.top
    setMiniPlayerPosition(clampPlayerPosition(
      miniPlayerRef.current,
      left + movement[0],
      top + movement[1],
    ))
  }

  function restoreStream() {
    if (!miniPlayer) return
    const { returnPage } = miniPlayer
    setMiniPlayer(null)
    setMiniPlayerPosition(null)
    onNavigate(returnPage)
  }

  function isStreamMinimized(stream) {
    return Boolean(miniPlayer && stream?.streamUrl === miniPlayer.stream.streamUrl)
  }

  async function stopStream() {
    const stopped = await stopLiveStreamRequest(accessToken)
    setMiniPlayer(null)
    setMiniPlayerPosition(null)
    setStopError('')
    notifyAppDataChanged()
    return stopped
  }

  async function confirmStopStream() {
    setStoppingStream(true)
    setStopError('')
    try {
      await stopStream()
      setStopConfirmationOpen(false)
    } catch (error) {
      setStopError(error.message)
    } finally {
      setStoppingStream(false)
    }
  }

  const context = { minimizeStream, isStreamMinimized, restoreStream, stopStream }

  return (
    <LiveStreamPlayerContext.Provider value={context}>
      {children}
      {miniPlayer && (
        <aside
          className={`live-stream-mini-player${isDragging ? ' is-dragging' : ''}`}
          aria-label="Minimized live stream"
          ref={miniPlayerRef}
          style={miniPlayerPosition ? {
            left: `${miniPlayerPosition.left}px`,
            top: `${miniPlayerPosition.top}px`,
            right: 'auto',
            bottom: 'auto',
          } : undefined}
        >
          <div
            className="live-stream-mini-header"
            role="group"
            tabIndex={0}
            aria-label="Move minimized live stream with pointer or arrow keys"
            onPointerDown={startDragging}
            onPointerMove={dragPlayer}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
            onLostPointerCapture={stopDragging}
            onKeyDown={movePlayerWithKeyboard}
          >
            <div className="live-stream-mini-title">
              <span><i /> LIVE</span>
              <strong>{miniPlayer.stream.title}</strong>
            </div>
              {canStopStream && (
                <button
                  className="live-stream-mini-stop"
                  type="button"
                  onClick={() => { setStopError(''); setStopConfirmationOpen(true) }}
                  aria-label="Stop live stream for everyone"
                  title="Stop live stream for everyone"
                >Stop</button>
              )}
            <button type="button" onClick={restoreStream} aria-label={`Return to ${miniPlayer.returnPage}`} title={`Return to ${miniPlayer.returnPage}`}>
              <Icon name="maximize" size={17} />
            </button>
            <button type="button" onClick={() => { setMiniPlayer(null); setMiniPlayerPosition(null) }} aria-label="Close live stream" title="Close live stream">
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
      <StopStreamDialog
        open={stopConfirmationOpen}
        busy={stoppingStream}
        error={stopError}
        onCancel={() => { setStopConfirmationOpen(false); setStopError('') }}
        onConfirm={confirmStopStream}
      />
    </LiveStreamPlayerContext.Provider>
  )
}