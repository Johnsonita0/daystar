const culturalCarolExpiry = Date.parse('2026-12-21T00:00:00+01:00')

export const culturalCarolAnnouncement = {
  id: 'cultural-carol-2026',
  title: 'Cultural Carol',
  body: 'A celebration of our culture, our faith and the birth of our Lord. Theme: “Good Tidings of Great Joy.” Join us for music, dance, drama, culture and the Word on Sunday, 20 December 2026 at 9:00 AM at RCCG Daystar Parish, 20 Adekunle Omirinde Street, Greenville Estate, Badore, Lagos.',
  published_at: '2026-12-08T12:00:00+01:00',
  media_type: 'image',
  media_url: '/cultural-carol-2026.png',
}

export function withCulturalCarolAnnouncement(announcements) {
  if (Date.now() >= culturalCarolExpiry) return announcements

  const existingIndex = announcements.findIndex((announcement) => (
    announcement.id === culturalCarolAnnouncement.id
    || announcement.title?.trim().toLowerCase() === culturalCarolAnnouncement.title.toLowerCase()
  ))
  if (existingIndex === -1) return [culturalCarolAnnouncement, ...announcements]

  return [
    announcements[existingIndex],
    ...announcements.slice(0, existingIndex),
    ...announcements.slice(existingIndex + 1),
  ]
}
