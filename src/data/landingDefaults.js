const reflections = [
  {
    title: 'Rooted in the Word',
    text: 'A life shaped by the Word can become a light and encouragement to someone else.',
    description: 'A quiet moment with Scripture can shape the way we see and serve the people around us.',
    reference: 'Psalm 119:105',
    image: 'photo-1504052434569-70ad5836ab65',
    imageAlt: 'An open Bible in a quiet moment',
    position: 'center 55%',
    category: 'The Word',
  },
  {
    title: 'A life of prayer',
    text: 'Prayer is not our last resort; it is an invitation to bring every part of life to God.',
    description: 'Bring your hopes, questions and gratitude into honest conversation with God.',
    reference: 'Philippians 4:6–7',
    image: 'photo-1511632765486-a01980e01a18',
    imageAlt: 'Friends sharing a moment together',
    position: 'center 45%',
    category: 'Prayer',
  },
  {
    title: 'Grace to grow',
    text: 'Grace gives us room to grow, and love gives us courage to begin again.',
    description: 'Each new day is an opportunity to receive grace and take another step forward.',
    reference: 'Lamentations 3:22–23',
    image: 'photo-1470252649378-9c29740c9fa8',
    imageAlt: 'Warm morning light over a green landscape',
    position: 'center 55%',
    category: 'Grace',
  },
  {
    title: 'Better together',
    text: 'We are strengthened when we worship, serve and walk through life together.',
    description: 'Faith communities help us encourage one another and put love into action.',
    reference: 'Hebrews 10:24–25',
    image: 'photo-1527529482837-4698179dc6ce',
    imageAlt: 'A joyful community celebrating together',
    position: 'center 45%',
    category: 'Community',
  },
]

export function removePastCulturalCarol(content) {
  if (!content) return content

  const isPastCarol = (item) => (
    item?.title?.trim().toLowerCase() === 'cultural carol'
    || item?.image === '/cultural-carol-2026.png'
  )

  return {
    ...content,
    heroSlides: content.heroSlides?.filter((item) => !isPastCarol(item)),
    gallery: content.gallery
      ? {
          ...content.gallery,
          photos: content.gallery.photos?.filter((item) => !isPastCarol(item)),
        }
      : content.gallery,
  }
}

export const defaultLandingContent = {
  heroSlides: reflections,
  about: {
    label: 'A PLACE TO BELONG',
    heading: 'Faith grows better together.',
    body: 'Welcome to RCCG Daystar Parish—a church family learning to follow Jesus, care for one another and make a difference in our community. Wherever you are on your faith journey, there is a place for you here.',
    cta: 'Plan a visit',
  },
  ministries: {
    label: 'LIFE AT DAYSTAR',
    heading: 'Find your place. Grow in your faith.',
    description: 'There are many ways to connect, learn and serve. Take a first step and discover where you fit.',
    items: [
      {
        label: 'WORSHIP',
        title: 'Gather in worship',
        description: 'Make space for prayer, praise and the life-giving message of the Gospel.',
        linkLabel: 'Join us this Sunday',
      },
      {
        label: 'COMMUNITY',
        title: 'Grow in community',
        description: 'Build meaningful friendships and find encouragement for everyday life.',
        linkLabel: 'Find your people',
      },
      {
        label: 'SERVICE',
        title: 'Serve with purpose',
        description: 'Use your gifts to care for others and make a difference together.',
        linkLabel: 'Explore serving',
      },
    ],
  },
  gallery: {
    label: 'MOMENTS & MEMORIES',
    heading: 'Stories of faith & fellowship.',
    note: 'Illustrative photos · Select a photo to read its story · Swipe to explore',
    photos: reflections.map((photo) => ({ ...photo })),
  },
  visit: {
    image: 'photo-1438232992991-995b7058bbb3',
    imageAlt: 'A church sanctuary prepared for worship',
    imageLabel: 'YOU ARE WELCOME HERE',
    label: 'YOUR NEXT SUNDAY',
    heading: 'We saved you a seat.',
    body: 'Come experience warm worship, a welcoming community and a message of hope. We look forward to meeting you.',
    serviceLabel: 'SUNDAY CELEBRATION SERVICE',
    serviceTime: 'Sunday · 8:00 AM',
    cta: 'Send visit request',
    note: 'Questions? Our parish team will be happy to help when you arrive.',
  },
  finalCta: {
    eyebrow: 'THERE’S A PLACE FOR YOU',
    heading: 'Come grow with us.',
    body: 'Take your next step with the Daystar family.',
    buttonLabel: 'Plan a visit',
  },
  footer: {
    brandLabel: 'RCCG DAYSTAR PARISH',
    tagline: 'FAITH · FAMILY · FELLOWSHIP',
  },
}
