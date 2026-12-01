import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import '../styles/searchable-select.css'

export default function SearchableSelect({
  name,
  options,
  value,
  defaultValue = '',
  onChange,
  placeholder = 'Choose an option',
  ariaLabel = placeholder,
  disabled = false,
  className = '',
  buttonRef,
}) {
  const isControlled = value !== undefined
  const [selectedValue, setSelectedValue] = useState(value ?? defaultValue)
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const generatedId = useId()
  const listboxId = `searchable-options-${generatedId}`
  const rootRef = useRef(null)
  const searchRef = useRef(null)
  const currentValue = isControlled ? value : selectedValue
  const selectedOption = options.find((option) => option.value === currentValue)
  const filteredOptions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()
    if (!normalizedSearch) return options
    return options.filter((option) => (
      option.label.toLocaleLowerCase().includes(normalizedSearch) ||
      option.group?.toLocaleLowerCase().includes(normalizedSearch)
    ))
  }, [options, search])

  useEffect(() => {
    if (isControlled) setSelectedValue(value)
  }, [isControlled, value])

  useEffect(() => {
    const handleOutsidePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', handleOutsidePointer)
    return () => document.removeEventListener('pointerdown', handleOutsidePointer)
  }, [])

  useEffect(() => {
    const form = rootRef.current?.closest('form')
    if (!form) return undefined
    const reset = () => {
      if (!isControlled) setSelectedValue(defaultValue)
      setSearch('')
      setIsOpen(false)
    }
    form.addEventListener('reset', reset)
    return () => form.removeEventListener('reset', reset)
  }, [defaultValue, isControlled])

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0)
      requestAnimationFrame(() => searchRef.current?.focus())
    }
  }, [isOpen])

  function choose(option) {
    if (option.disabled) return
    if (!isControlled) setSelectedValue(option.value)
    onChange?.(option.value)
    setIsOpen(false)
    setSearch('')
  }

  function handleSearchKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      setIsOpen(false)
      setSearch('')
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, filteredOptions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && filteredOptions[activeIndex]) {
      event.preventDefault()
      choose(filteredOptions[activeIndex])
    }
  }

  return (
    <div className={`searchable-select${isOpen ? ' is-open' : ''}${className ? ` ${className}` : ''}`} ref={rootRef}>
      {name && <input type="hidden" name={name} value={currentValue ?? ''} />}
      <button
        aria-label={ariaLabel}
        aria-controls={isOpen ? listboxId : undefined}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className="searchable-select-trigger"
        disabled={disabled}
        ref={buttonRef}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setIsOpen(true)
          }
        }}
        onClick={() => setIsOpen((open) => !open)}
        role="combobox"
        type="button"
      >
        <span className={!selectedOption ? 'searchable-select-placeholder' : ''}>
          {selectedOption?.label || placeholder}
        </span>
        <span className="searchable-select-chevron" aria-hidden="true">⌄</span>
      </button>
      {isOpen && (
        <div className="searchable-select-menu">
          <input
            aria-label={`Search ${ariaLabel.toLocaleLowerCase()}`}
            aria-controls={listboxId}
            aria-activedescendant={filteredOptions[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined}
            autoComplete="off"
            className="searchable-select-search"
            onChange={(event) => {
              setSearch(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder="Type to search…"
            ref={searchRef}
            role="searchbox"
            value={search}
          />
          <div className="searchable-select-options" id={listboxId} role="listbox" aria-label={ariaLabel}>
            {filteredOptions.map((option, index) => (
              <Fragment key={option.value}>
                {option.group && option.group !== filteredOptions[index - 1]?.group && (
                  <div className="searchable-select-group-label" role="presentation">{option.group}</div>
                )}
                <button
                  aria-selected={option.value === currentValue}
                  className={`searchable-select-option${index === activeIndex ? ' is-highlighted' : ''}`}
                  disabled={option.disabled}
                  id={`${listboxId}-option-${index}`}
                  onClick={() => choose(option)}
                  onMouseEnter={() => setActiveIndex(index)}
                  role="option"
                  type="button"
                >
                  {option.label}
                </button>
              </Fragment>
            ))}
            {filteredOptions.length === 0 && (
              <p className="searchable-select-empty">No matching options</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
