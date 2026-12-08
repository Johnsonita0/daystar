export const MESSAGE_EMOJIS = [
  { emoji: '😀', label: 'Grinning face' },
  { emoji: '😂', label: 'Face with tears of joy' },
  { emoji: '🥰', label: 'Smiling face with hearts' },
  { emoji: '😍', label: 'Heart eyes' },
  { emoji: '😊', label: 'Smiling face' },
  { emoji: '😭', label: 'Loudly crying face' },
  { emoji: '🙏', label: 'Folded hands' },
  { emoji: '❤️', label: 'Red heart' },
  { emoji: '💕', label: 'Two hearts' },
  { emoji: '🎉', label: 'Party popper' },
  { emoji: '👏', label: 'Clapping hands' },
  { emoji: '🔥', label: 'Fire' },
  { emoji: '🙌', label: 'Raising hands' },
  { emoji: '🥳', label: 'Partying face' },
  { emoji: '🤗', label: 'Hugging face' },
  { emoji: '💪', label: 'Flexed biceps' },
]

export const MESSAGE_STICKERS = [
  { id: 'celebrate', emoji: '🎉', label: 'Celebrate' },
  { id: 'love', emoji: '❤️', label: 'Sending love' },
  { id: 'prayer', emoji: '🙏', label: 'Praying for you' },
  { id: 'applause', emoji: '👏', label: 'Well done' },
  { id: 'joy', emoji: '🥳', label: 'So happy' },
  { id: 'strength', emoji: '💪', label: 'Stay strong' },
]

export function createStickerToken(stickerId) {
  return `[[sticker:${stickerId}]]`
}
