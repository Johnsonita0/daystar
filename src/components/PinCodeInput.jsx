import { useRef } from 'react'
import '../styles/pin-code-input.css'

export default function PinCodeInput({ id, label, value, onChange, autoFocus = false, autoComplete = 'off', disabled = false }) {
  const inputs = useRef([])

  function focusInput(index) {
    inputs.current[index]?.focus()
  }

  function handleChange(index, event) {
    const digits = event.target.value.replace(/\D/g, '')
    if (digits.length > 1) {
      const pastedPin = digits.slice(0, 4)
      onChange(pastedPin)
      focusInput(Math.min(pastedPin.length, 3))
      return
    }

    if (!digits) {
      if (index < value.length) {
        onChange(`${value.slice(0, index)}${value.slice(index + 1)}`)
      }
      return
    }

    const nextValue = index >= value.length
      ? `${value}${digits}`
      : `${value.slice(0, index)}${digits}${value.slice(index + 1)}`
    onChange(nextValue.slice(0, 4))
    if (nextValue.length < 4) focusInput(nextValue.length)
  }

  function handleKeyDown(index, event) {
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      focusInput(index - 1)
    } else if (event.key === 'ArrowRight' && index < 3) {
      event.preventDefault()
      focusInput(index + 1)
    } else if (event.key === 'Backspace' && !value[index] && index > 0) {
      event.preventDefault()
      onChange(value.slice(0, -1))
      focusInput(Math.min(value.length - 1, 3))
    }
  }

  function handlePaste(event) {
    const pastedPin = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
    if (!pastedPin) return
    event.preventDefault()
    onChange(pastedPin)
    focusInput(Math.min(pastedPin.length, 3))
  }

  return (
    <div className="pin-code-field">
      <span className="pin-code-label" id={`${id}-label`}>{label}</span>
      <div className="pin-code-inputs" role="group" aria-labelledby={`${id}-label`}>
        {Array.from({ length: 4 }, (_, index) => (
          <input
            key={`${id}-${index}`}
            id={`${id}-${index + 1}`}
            className="pin-code-digit"
            type="password"
            inputMode="numeric"
            autoComplete={index === 0 ? autoComplete : 'off'}
            pattern="[0-9]"
            maxLength={1}
            aria-label={`${label}, digit ${index + 1} of 4`}
            ref={(element) => { inputs.current[index] = element }}
            value={value[index] || ''}
            onChange={(event) => handleChange(index, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={handlePaste}
            onFocus={() => {
              if (value.length < 4 && index > value.length) focusInput(value.length)
            }}
            autoFocus={autoFocus && index === 0}
            disabled={disabled}
            required
          />
        ))}
      </div>
    </div>
  )
}