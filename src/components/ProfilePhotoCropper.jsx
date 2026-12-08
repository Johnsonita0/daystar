import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import '../styles/photo-gallery.css'

const cropOutputSize = 512

function centeredOffset(imageWidth, imageHeight, viewportSize, scale) {
  return {
    x: (viewportSize - imageWidth * scale) / 2,
    y: (viewportSize - imageHeight * scale) / 2,
  }
}

function constrainOffset(offset, imageWidth, imageHeight, viewportSize, scale) {
  return {
    x: Math.min(0, Math.max(viewportSize - imageWidth * scale, offset.x)),
    y: Math.min(0, Math.max(viewportSize - imageHeight * scale, offset.y)),
  }
}

const ProfilePhotoCropper = forwardRef(function ProfilePhotoCropper({ file, onError }, ref) {
  const [imageUrl, setImageUrl] = useState('')
  const [imageDimensions, setImageDimensions] = useState(null)
  const [viewportSize, setViewportSize] = useState(280)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const viewportRef = useRef(null)
  const imageRef = useRef(null)
  const dragRef = useRef(null)

  const scale = imageDimensions
    ? Math.max(viewportSize / imageDimensions.width, viewportSize / imageDimensions.height) * zoom
    : 1

  useEffect(() => {
    const url = URL.createObjectURL(file)
    setImageUrl(url)
    setImageDimensions(null)
    setZoom(1)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return undefined

    const updateSize = () => {
      const width = Math.min(280, Math.floor(viewport.getBoundingClientRect().width))
      if (width > 0) setViewportSize(width)
    }
    updateSize()
    if (typeof ResizeObserver === 'undefined') return undefined

    const observer = new ResizeObserver(updateSize)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!imageDimensions) return
    setOffset(centeredOffset(imageDimensions.width, imageDimensions.height, viewportSize, scale))
  }, [imageDimensions, scale, viewportSize])

  useImperativeHandle(ref, () => ({
    async createCroppedFile() {
      const image = imageRef.current
      if (!imageDimensions || !image?.complete || !viewportSize) {
        throw new Error('Wait for the profile photo preview to finish loading.')
      }

      const canvas = document.createElement('canvas')
      canvas.width = cropOutputSize
      canvas.height = cropOutputSize
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Your browser could not prepare the cropped profile photo.')

      const sourceSize = viewportSize / scale
      const sourceX = Math.min(
        imageDimensions.width - sourceSize,
        Math.max(0, -offset.x / scale),
      )
      const sourceY = Math.min(
        imageDimensions.height - sourceSize,
        Math.max(0, -offset.y / scale),
      )
      context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceSize,
        sourceSize,
        0,
        0,
        cropOutputSize,
        cropOutputSize,
      )
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result)
          else reject(new Error('Your browser could not create the cropped profile photo.'))
        }, 'image/jpeg', 0.9)
      })
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'profile-photo'
      return new File([blob], `${baseName}-cropped.jpg`, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      })
    },
  }), [file, imageDimensions, offset, scale, viewportSize])

  function moveImage(event) {
    if (!dragRef.current || !imageDimensions) return
    const drag = dragRef.current
    setOffset(constrainOffset({
      x: drag.x + event.clientX - drag.pointerX,
      y: drag.y + event.clientY - drag.pointerY,
    }, imageDimensions.width, imageDimensions.height, viewportSize, scale))
  }

  function nudgeImage(event) {
    if (!imageDimensions) return
    const nudges = {
      ArrowLeft: { x: 6, y: 0 },
      ArrowRight: { x: -6, y: 0 },
      ArrowUp: { x: 0, y: 6 },
      ArrowDown: { x: 0, y: -6 },
    }
    const nudge = nudges[event.key]
    if (!nudge) return
    event.preventDefault()
    setOffset((current) => constrainOffset({
      x: current.x + nudge.x,
      y: current.y + nudge.y,
    }, imageDimensions.width, imageDimensions.height, viewportSize, scale))
  }

  function updateZoom(event) {
    const nextZoom = Number(event.target.value)
    setZoom(nextZoom)
    if (imageDimensions) {
      const nextScale = Math.max(
        viewportSize / imageDimensions.width,
        viewportSize / imageDimensions.height,
      ) * nextZoom
      setOffset(centeredOffset(imageDimensions.width, imageDimensions.height, viewportSize, nextScale))
    }
  }

  return (
    <div className="profile-photo-cropper">
      <div
        className="profile-photo-crop-viewport"
        ref={viewportRef}
        role="group"
        aria-label="Profile photo crop area. Drag the image or use the arrow keys to position your face."
        tabIndex={0}
        onKeyDown={nudgeImage}
        onPointerDown={(event) => {
          if (!imageDimensions) return
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          dragRef.current = {
            pointerX: event.clientX,
            pointerY: event.clientY,
            x: offset.x,
            y: offset.y,
          }
        }}
        onPointerMove={moveImage}
        onPointerUp={() => { dragRef.current = null }}
        onPointerCancel={() => { dragRef.current = null }}
      >
        {imageUrl && (
          <img
            ref={imageRef}
            src={imageUrl}
            alt=""
            draggable="false"
            style={{
              width: imageDimensions ? imageDimensions.width * scale : undefined,
              height: imageDimensions ? imageDimensions.height * scale : undefined,
              left: offset.x,
              top: offset.y,
            }}
            onLoad={(event) => {
              const { naturalWidth, naturalHeight } = event.currentTarget
              setImageDimensions({ width: naturalWidth, height: naturalHeight })
            }}
            onError={() => onError('The selected photo could not be opened. Choose another image.')}
          />
        )}
        {imageDimensions && <span className="profile-photo-crop-guide" aria-hidden="true" />}
      </div>
      <label className="profile-photo-crop-zoom">
        <span>Zoom</span>
        <input
          type="range"
          min="1"
          max="3"
          step="0.01"
          value={zoom}
          disabled={!imageDimensions}
          onChange={updateZoom}
          aria-label="Zoom profile photo"
        />
      </label>
      <p className="profile-photo-crop-help">Drag the photo to center your face in the circle. Use the slider to zoom.</p>
    </div>
  )
})

export default ProfilePhotoCropper
