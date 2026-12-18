export function cleanDisplayName(displayName) {
  let name = String(displayName || '').trim()
  name = name.replace(/^E{2,}(?=[A-Za-z])/i, 'E')
  const roleIndex = name.search(/worker/i)
  if (roleIndex >= 0) name = name.slice(0, roleIndex).trim()
  name = name.replace(/\s{2,}/g, ' ')
  return name
}
