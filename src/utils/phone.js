export function normalizeWhatsAppNumber(phone, defaultCountryCode = '234') {
  if (typeof phone !== 'string') return ''
  let digits = phone.replace(/[^\d]/g, '')
  if (!digits) return ''
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) digits = `${defaultCountryCode}${digits.slice(1)}`
  if (digits.length >= 10 && digits.length <= 15) return digits
  return ''
}

export function getWhatsAppUrl(phone, message) {
  const number = normalizeWhatsAppNumber(phone)
  if (!number) return ''
  return `https://wa.me/${number}?${new URLSearchParams({ text: message || '' }).toString()}`
}
