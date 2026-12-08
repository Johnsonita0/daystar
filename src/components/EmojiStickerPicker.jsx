import { useState } from 'react'
import { createStickerToken, MESSAGE_EMOJIS, MESSAGE_STICKERS } from '../utils/messageExpressions.js'
import '../styles/message-expressions.css'

export default function EmojiStickerPicker({ onSelect }) {
  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('emoji')

  function handleKeyDown(event) {
    if (event.key === 'Escape') setIsOpen(false)
  }

  return (
    <div className="message-expression-picker" onKeyDown={handleKeyDown}>
      <button
        className="message-expression-toggle"
        type="button"
        aria-label="Add emoji or sticker"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        😊
      </button>
      {isOpen && (
        <div className="message-expression-panel" role="dialog" aria-label="Choose an emoji or sticker">
          <div className="message-expression-tabs" role="tablist" aria-label="Message extras">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'emoji'}
              onClick={() => setActiveTab('emoji')}
            >Emoji</button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'sticker'}
              onClick={() => setActiveTab('sticker')}
            >Stickers</button>
            <button
              className="message-expression-close"
              type="button"
              aria-label="Close emoji and sticker picker"
              onClick={() => setIsOpen(false)}
            >×</button>
          </div>
          {activeTab === 'emoji' ? (
            <div className="message-expression-grid" role="group" aria-label="Emoji">
              {MESSAGE_EMOJIS.map(({ emoji, label }) => (
                <button
                  type="button"
                  key={label}
                  aria-label={label}
                  title={label}
                  onClick={() => onSelect(emoji)}
                >{emoji}</button>
              ))}
            </div>
          ) : (
            <div className="message-sticker-grid" role="group" aria-label="Stickers">
              {MESSAGE_STICKERS.map((sticker) => (
                <button
                  type="button"
                  key={sticker.id}
                  aria-label={`${sticker.label} sticker`}
                  onClick={() => onSelect(createStickerToken(sticker.id))}
                >
                  <span aria-hidden="true">{sticker.emoji}</span>
                  <small>{sticker.label}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
