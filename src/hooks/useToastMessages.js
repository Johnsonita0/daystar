import { useEffect, useRef } from 'react'
import { notifyToast } from '../components/Toast.jsx'

export default function useToastMessages(messages) {
  const previousMessages = useRef({})

  useEffect(() => {
    const currentMessages = {}
    for (const { key, message, type = 'error' } of messages) {
      currentMessages[key] = message
      if (message && previousMessages.current[key] !== message) {
        notifyToast(message, type)
      }
    }
    previousMessages.current = currentMessages
  })
}
