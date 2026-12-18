export function cleanDisplayName(displayName) {
  let name = String(displayName || '').trim()
  name = name.replace(/^E{2,}(?=[A-Za-z])/i, 'E')
  name = name.replace(/(worker|member)$/i, '')
  name = name.replace(/\s+(worker|member)$/i, '')
  name = name.replace(/\s{2,}/g, ' ')
  return name
}
