import { useEffect, useState } from 'react'
import { parishBrand } from '../data/parishBrand.js'
import '../styles/carol-program.css'

const slides = [
  {
    image: '/cultural-carol-2026.png',
    alt: 'Cultural Carol programme poster',
    label: 'Good Tidings of Great Joy',
  },
  {
    image: 'photo-1504052434569-70ad5836ab65',
    alt: 'An open Bible in a quiet moment',
    label: 'A celebration of faith',
  },
  {
    image: 'photo-1511632765486-a01980e01a18',
    alt: 'Friends sharing a joyful moment',
    label: 'Faith and fellowship',
  },
  {
    image: 'photo-1470252649378-9c29740c9fa8',
    alt: 'Warm morning light across a landscape',
    label: 'A season of hope',
  },
  {
    image: 'photo-1527529482837-4698179dc6ce',
    alt: 'A community celebrating together',
    label: 'Together in celebration',
  },
  {
    image: 'photo-1438232992991-995b7058bbb3',
    alt: 'A church sanctuary prepared for worship',
    label: 'Join us in worship',
  },
  {
    image: 'photo-1507692049790-de58290a4334',
    alt: 'A church interior filled with warm light',
    label: 'An evening of praise',
  },
  {
    image: 'photo-1511795409834-ef04bbd61622',
    alt: 'A gathering space decorated for a celebration',
    label: 'Music, culture and joy',
  },
  {
    image: 'photo-1517248135467-4c7edcad34c4',
    alt: 'A warmly lit gathering place',
    label: 'A place for everyone',
  },
  {
    image: 'photo-1516589178581-6cd7833ae3b2',
    alt: 'A group sharing a meaningful moment',
    label: 'Celebrate with the Daystar family',
  },
]

const programme = [
  { title: 'Opening prayer', duration: '5 mins', illustration: '🙏' },
  { title: 'Praise & worship', duration: '15 mins', illustration: '🎼' },
  { title: '1st Bible Reading / 1st Carol hymn', duration: '10 mins', scripture: 'Isaiah 9:6–7', hymns: ['1st Carol hymn'], illustration: '📖' },
  { title: 'Breakthrough prayer', duration: '10 mins', illustration: '✨' },
  { title: '2nd Bible Reading / Cultural Carol Group 1 & 3', duration: '25 mins', scripture: 'Luke 2:8–14', illustration: '🎭' },
  { title: 'Teens performance', duration: null, illustration: '🎤' },
  { title: 'Covenant offering', duration: '10 mins', illustration: '💛' },
  { title: 'Word', duration: '25 mins', illustration: '📜' },
  { title: 'Tithe & offering', duration: '10 mins', illustration: '🎁' },
  { title: 'Cultural Carol Group 2 & 4', duration: '25 mins', illustration: '🥁' },
  { title: '3rd Bible Reading / Daystar Choir', duration: '20 mins', illustration: '🎶' },
  { title: 'Announcement', duration: '5 mins', illustration: '📣' },
  { title: '4th Bible Reading / Silent Night / Benediction', duration: '15 mins', hymns: ['Silent Night'], illustration: '🌙' },
]

const tabs = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'programme', label: 'Programme', icon: '☷' },
  { id: 'content', label: 'Content', icon: '♫' },
]

function slideUrl(image) {
  if (image.startsWith('/')) return image
  return `https://images.unsplash.com/${image}?auto=format&fit=crop&w=1800&q=85`
}

function durationLabel(item) {
  return item.duration || 'Duration not specified'
}

function ProgrammeList({ onSelect, compact = false, selectedIndex = null }) {
  return (
    <ol className={`carol-programme-list${compact ? ' is-compact' : ''}`}>
      {programme.map((item, index) => (
        <li key={item.title}>
          <button
            type="button"
            className={`carol-programme-item${selectedIndex === index ? ' is-selected' : ''}`}
            onClick={() => onSelect(item, index)}
            aria-pressed={selectedIndex === index}
          >
            <span className="carol-programme-leading">
              <span className="carol-programme-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="carol-programme-illustration" aria-hidden="true">{item.illustration}</span>
            </span>
            <span className="carol-programme-name">{item.title}</span>
            <span className="carol-programme-duration">{durationLabel(item)}</span>
            {compact && <span className="carol-programme-arrow" aria-hidden="true">›</span>}
          </button>
        </li>
      ))}
    </ol>
  )
}

function ProgrammeContent({ item }) {
  if (!item) {
    return (
      <p className="carol-content-empty">
        Choose a programme item to see its content here.
      </p>
    )
  }

  return (
    <article className="carol-content-panel" aria-labelledby="carol-content-title">
      <div className="carol-content-meta">
        <span className="carol-section-label">PROGRAMME ITEM {String(item.index + 1).padStart(2, '0')}</span>
        <span>{durationLabel(item)}</span>
      </div>
      <h2 id="carol-content-title">{item.title}</h2>
      {item.scripture && (
        <div className="carol-scripture-reference">
          <span>BIBLE READING</span>
          <strong>{item.scripture}</strong>
        </div>
      )}
      <div className="carol-content-illustration" aria-hidden="true">
        <span>{item.illustration}</span>
        <i>✦</i>
        <i>✧</i>
      </div>
      {item.hymns && (
        <section className="carol-hymn-lyrics" aria-label="Hymn lyrics">
          {item.hymns.map((hymn) => (
            <article key={hymn}>
              <h3>{hymn}</h3>
              <p>Lyrics will appear here when they are provided.</p>
            </article>
          ))}
        </section>
      )}
    </article>
  )
}

export default function CarolProgramPage() {
  const [activeTab, setActiveTab] = useState('home')
  const [activeSlide, setActiveSlide] = useState(0)
  const [selectedItem, setSelectedItem] = useState(null)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (isPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [isPaused])

  function changeSlide(direction) {
    setActiveSlide((current) => (current + direction + slides.length) % slides.length)
  }

  function handleProgrammeSelect(item, index) {
    setSelectedItem({ ...item, index })
    setActiveTab('content')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleTabSelect(tabId) {
    setActiveTab(tabId)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className={`carol-page${activeTab === 'home' ? ' is-home' : ''}${activeTab === 'content' ? ' is-content' : ''}`}>
      <header className={`carol-header${activeTab === 'home' ? '' : ' is-sticky'}`}>
        <a className="carol-brand" href="/" aria-label="Daystar Parish home">
          <img src={parishBrand.logoPath} alt="" />
          <span><strong>DAYSTAR</strong><small>CAROL SERVICE</small></span>
        </a>
        <a className="carol-back-link" href="/">Daystar Parish <span aria-hidden="true">↗</span></a>
      </header>

      <div className="carol-page-content">
        {activeTab === 'home' && (
          <section className="carol-home" aria-label="Cultural Carol home">
            <div className="carol-hero">
              {slides.map((slide, index) => (
                <img
                  key={slide.image}
                  className={`carol-hero-image${index === activeSlide ? ' is-active' : ''}`}
                  src={slideUrl(slide.image)}
                  alt={slide.alt}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  aria-hidden={index !== activeSlide}
                />
              ))}
              <div className="carol-hero-shade" />
              <div className="carol-hero-copy" key={activeSlide}>
                <span className="carol-eyebrow"><i /> RCCG DAYSTAR PARISH <i /></span>
                <p className="carol-hero-kicker">CULTURAL CAROL 2026</p>
                <h1>Good Tidings<br />of Great Joy</h1>
                <p className="carol-hero-caption">{slides[activeSlide].label}</p>
                <p className="carol-hero-date">SUNDAY, 20 DECEMBER · 9:00 AM</p>
                <button type="button" className="carol-hero-cta" onClick={() => setActiveTab('programme')}>
                  Explore the programme <span aria-hidden="true">→</span>
                </button>
              </div>
              <div className="carol-carousel-controls">
                <button type="button" onClick={() => changeSlide(-1)} aria-label="Previous photo">‹</button>
                <div className="carol-slide-dots" role="group" aria-label="Choose a photo">
                  {slides.map((slide, index) => (
                    <button
                      type="button"
                      key={slide.image}
                      className={`carol-slide-dot${index === activeSlide ? ' is-active' : ''}`}
                      aria-label={`Show photo ${index + 1}: ${slide.label}`}
                      aria-pressed={index === activeSlide}
                      onClick={() => setActiveSlide(index)}
                    />
                  ))}
                </div>
                <span className="carol-slide-count">{String(activeSlide + 1).padStart(2, '0')} / 10</span>
                <button
                  type="button"
                  onClick={() => setIsPaused((paused) => !paused)}
                  aria-label={isPaused ? 'Play photo slider' : 'Pause photo slider'}
                >{isPaused ? '▶' : 'Ⅱ'}</button>
                <button type="button" onClick={() => changeSlide(1)} aria-label="Next photo">›</button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'programme' && (
          <section className="carol-list-page">
            <div className="carol-section-intro">
              <span className="carol-section-label">GOOD TIDINGS OF GREAT JOY</span>
              <h1>Programme</h1>
              <p>Tap any item to view its details.</p>
            </div>
            <ProgrammeList compact selectedIndex={selectedItem?.index} onSelect={handleProgrammeSelect} />
          </section>
        )}

        {activeTab === 'content' && (
          <section className="carol-list-page">
            <div className="carol-section-intro">
              <span className="carol-section-label">CULTURAL CAROL 2026</span>
              <h1>Programme content</h1>
              <p>The selected item from the programme.</p>
            </div>
            <ProgrammeContent item={selectedItem} />
          </section>
        )}
      </div>

      {activeTab === 'content' && (
        <div className="carol-content-return-bar">
          <button type="button" onClick={() => handleTabSelect('programme')}>
            <span aria-hidden="true">←</span> Return to programme list
          </button>
        </div>
      )}

      <nav className="carol-bottom-nav" aria-label="Carol service navigation">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            className={`carol-bottom-tab${activeTab === tab.id ? ' is-active' : ''}`}
            onClick={() => handleTabSelect(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            <span className="carol-tab-icon" aria-hidden="true">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

    </main>
  )
}
