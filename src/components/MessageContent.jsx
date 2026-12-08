import { MESSAGE_STICKERS } from '../utils/messageExpressions.js'
import '../styles/message-expressions.css'

export default function MessageContent({ content }) {
  const text = typeof content === 'string' ? content : ''
  const stickersById = new Map(MESSAGE_STICKERS.map((sticker) => [sticker.id, sticker]))
  const tokenPattern = /\[\[sticker:([a-z0-9_-]+)\]\]/gi
  const parts = []
  let cursor = 0
  let match

  while ((match = tokenPattern.exec(text)) !== null) {
    const sticker = stickersById.get(match[1].toLowerCase())
    if (!sticker) continue
    if (match.index > cursor) parts.push(text.slice(cursor, match.index))
    parts.push(
      <span className="message-content-sticker" role="img" aria-label={`${sticker.label} sticker`} key={`sticker-${match.index}`}>
        {sticker.emoji}
        <small>{sticker.label}</small>
      </span>,
    )
    cursor = match.index + match[0].length
  }

  if (!parts.length) return text
  if (cursor < text.length) parts.push(text.slice(cursor))
  return parts
}
