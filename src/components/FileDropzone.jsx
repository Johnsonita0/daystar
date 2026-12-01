import { useEffect, useRef, useState } from 'react'
import { notifyToast } from './Toast.jsx'
import '../styles/file-dropzone.css'

function formatFileSize(size) {
  if (size === 0) return 'Empty file'
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function isAcceptedFile(file, accept) {
  return accept.split(',').some((value) => {
    const type = value.trim().toLowerCase()
    if (type.startsWith('.')) return file.name.toLowerCase().endsWith(type)
    if (type.endsWith('/*')) return file.type.toLowerCase().startsWith(type.slice(0, -1))
    return file.type.toLowerCase() === type
  })
}

export default function FileDropzone({
  file,
  onChange,
  accept,
  label,
  invalidMessage,
  maxFileSize,
  maxFileSizeMessage,
  disabled = false,
}) {
  const inputRef = useRef(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (!file || !/^(image|audio|video)\//.test(file.type)) {
      setPreviewUrl('')
      return undefined
    }

    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  function chooseFile(candidate) {
    if (!candidate || disabled) return
    if (!isAcceptedFile(candidate, accept)) {
      if (inputRef.current) inputRef.current.value = ''
      notifyToast(invalidMessage || `Choose a valid ${label.toLowerCase()} file.`, 'error')
      return
    }
    if (maxFileSize && candidate.size > maxFileSize) {
      if (inputRef.current) inputRef.current.value = ''
      notifyToast(maxFileSizeMessage || `${label} files must be ${formatFileSize(maxFileSize)} or smaller.`, 'error')
      return
    }
    onChange(candidate)
  }

  function openFilePicker() {
    if (!disabled) inputRef.current?.click()
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openFilePicker()
    }
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    if (disabled) return
    chooseFile(event.dataTransfer.files[0])
  }

  const fileKind = file?.type.startsWith('image/')
    ? 'IMAGE'
    : file?.type.startsWith('audio/')
      ? 'AUDIO'
      : file?.type.startsWith('video/')
        ? 'VIDEO'
        : 'CSV'

  return (
    <div
      className={`file-dropzone${isDragging ? ' is-dragging' : ''}${file ? ' has-file' : ''}`}
      aria-disabled={disabled}
      onDragEnter={(event) => {
        event.preventDefault()
        if (!disabled) setIsDragging(true)
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false)
      }}
      onDrop={handleDrop}
    >
      <div className="file-dropzone-main">
        <div
          className="file-dropzone-picker"
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label={`Choose ${label}`}
          aria-disabled={disabled}
          onClick={(event) => {
            if (event.target !== inputRef.current) openFilePicker()
          }}
          onKeyDown={handleKeyDown}
        >
          <input
            ref={inputRef}
            className="file-dropzone-input"
            type="file"
            accept={accept}
            aria-label={`Choose ${label}`}
            disabled={disabled}
            onChange={(event) => chooseFile(event.target.files[0])}
          />
          {file ? (
            <div className="file-dropzone-preview">
              {file.type.startsWith('image/') && previewUrl
                ? <img src={previewUrl} alt={`Preview of ${file.name}`} />
                : <span className="file-dropzone-icon" aria-hidden="true">{fileKind}</span>}
              <span>
                <strong>{file.name}</strong>
                <small>{formatFileSize(file.size)} · Click or drop another file to replace</small>
              </span>
            </div>
          ) : (
            <span className="file-dropzone-empty">
              <span className="file-dropzone-icon" aria-hidden="true">+</span>
              <strong>Drop {label.toLowerCase()} here or browse</strong>
              <small>{accept.includes('image/') ? 'JPEG, PNG, or WebP' : 'Choose a supported file'}</small>
            </span>
          )}
        </div>
        {file && previewUrl && file.type.startsWith('audio/') && (
          <audio className="file-dropzone-media-preview" controls preload="metadata" src={previewUrl}>
            Audio preview is not supported by this browser.
          </audio>
        )}
        {file && previewUrl && file.type.startsWith('video/') && (
          <video className="file-dropzone-media-preview" controls playsInline preload="metadata" src={previewUrl}>
            Video preview is not supported by this browser.
          </video>
        )}
      </div>
      {file && (
        <button
          type="button"
          className="file-dropzone-remove"
          aria-label="Remove selected file"
          disabled={disabled}
          onClick={() => {
            onChange(null)
            if (inputRef.current) inputRef.current.value = ''
          }}
        >
          Remove
        </button>
      )}
    </div>
  )
}
