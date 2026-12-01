import { useEffect, useRef, useState } from 'react'
import '../styles/landing-page.css'

const reflections = [
  {
    title: 'Faith for the journey',
    text: 'Faith is not measured by the size of the storm, but by the One who walks with us through it.',
    description: 'A reminder to meet every season with confidence in God’s presence and care.',
    reference: 'Psalm 46:1',
    image: 'photo-1507692049790-de58290a4334',
    imageAlt: 'A congregation gathered in worship',
    position: 'center 45%',
    category: 'Faith',
  },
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

function photoUrl(image, width = 1200) {
  return `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=85`
}

function Brand() {
  return (
    <a className="landing-brand" href="#home" onClick={(event) => {
      event.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }}>
      <img src="/logo/logo%202.png" alt="" />
      <span><strong>DAYSTAR</strong><small>RCCG DAYSTAR PARISH</small></span>
    </a>
  )
}

export default function LandingPage({ onApply }) {
  const [activeReflection, setActiveReflection] = useState(0)
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [isPaused, setIsPaused] = useState(false)
  const [isPastHero, setIsPastHero] = useState(false)
  const header = useRef(null)
  const hero = useRef(null)
  const galleryTrack = useRef(null)
  const modal = useRef(null)
  const closeButton = useRef(null)
  const lastTrigger = useRef(null)

  function scrollToVisit() {
    document.getElementById('visit')?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    const headerElement = header.current
    const heroElement = hero.current
    if (!headerElement || !heroElement) return undefined

    function updateHeader() {
      setIsPastHero(heroElement.getBoundingClientRect().bottom <= headerElement.offsetHeight)
    }

    updateHeader()
    window.addEventListener('scroll', updateHeader, { passive: true })
    window.addEventListener('resize', updateHeader)
    return () => {
      window.removeEventListener('scroll', updateHeader)
      window.removeEventListener('resize', updateHeader)
    }
  }, [])

  useEffect(() => {
    if (isPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = window.setInterval(() => {
      setActiveReflection((current) => (current + 1) % reflections.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [isPaused])

  useEffect(() => {
    if (!selectedPhoto) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setSelectedPhoto(null)
        return
      }

      if (event.key !== 'Tab') return
      const focusableElements = modal.current?.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex="-1"])')
      if (!focusableElements?.length) return

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      lastTrigger.current?.focus()
    }
  }, [selectedPhoto])

  function moveGallery(direction) {
    const track = galleryTrack.current
    if (!track) return
    track.scrollBy({
      left: direction * track.clientWidth * 0.78,
      behavior: 'smooth',
    })
  }

  function openPhoto(photo, event) {
    lastTrigger.current = event.currentTarget
    setSelectedPhoto(photo)
  }

  const currentReflection = reflections[activeReflection]

  return (
    <main className="landing-page" id="home">
      <header ref={header} className={`landing-header${isPastHero ? ' is-scrolled' : ''}`}>
        <div className="landing-header-inner">
          <Brand />
          <nav className="landing-nav" aria-label="Main navigation">
            <a href="#about">About</a>
            <a href="#ministries">Ministries</a>
            <a href="#gallery">Gallery</a>
            <a href="#visit">Visit us</a>
          </nav>
          <div className="landing-header-actions">
            <a className="landing-signin-button" href="/app/signin">Members sign in</a>
            <button className="landing-header-cta" onClick={scrollToVisit}>Plan a visit</button>
          </div>
        </div>
      </header>

      <section ref={hero} className="landing-hero" aria-label="Faith reflections">
        <img
          key={currentReflection.image}
          className="landing-hero-image"
          src={photoUrl(currentReflection.image, 2000)}
          alt={currentReflection.imageAlt}
          style={{ objectPosition: currentReflection.position }}
        />
        <div className="landing-hero-shade" />
        <div className="landing-hero-content">
          <span className="landing-eyebrow"><i /> RCCG DAYSTAR PARISH <i /></span>
          <p className="landing-hero-kicker">A MOMENT TO REFLECT · {String(activeReflection + 1).padStart(2, '0')} / 05</p>
          <h1>{currentReflection.title}</h1>
          <blockquote>“{currentReflection.text}”</blockquote>
          <p className="landing-hero-reference">{currentReflection.reference}</p>
          <div className="landing-hero-actions">
            <button className="landing-primary-button" onClick={scrollToVisit}>Plan your visit</button>
            <a className="landing-text-button" href="#about">Discover Daystar</a>
          </div>
        </div>
        <div className="landing-hero-controls">
          <button
            className="landing-slide-toggle"
            aria-label={isPaused ? 'Play reflections' : 'Pause reflections'}
            onClick={() => setIsPaused((paused) => !paused)}
          >{isPaused ? '▶' : 'Ⅱ'}</button>
          <div className="landing-slide-dots" role="group" aria-label="Choose a reflection">
            {reflections.map((reflection, index) => (
              <button
                key={reflection.title}
                className={`landing-slide-dot${index === activeReflection ? ' is-active' : ''}`}
                aria-label={`Show reflection ${index + 1}: ${reflection.title}`}
                aria-pressed={index === activeReflection}
                onClick={() => setActiveReflection(index)}
              />
            ))}
          </div>
          <div className="landing-slide-arrows">
            <button aria-label="Previous reflection" onClick={() => setActiveReflection((activeReflection + reflections.length - 1) % reflections.length)}>PREV</button>
            <button aria-label="Next reflection" onClick={() => setActiveReflection((activeReflection + 1) % reflections.length)}>NEXT</button>
          </div>
        </div>
        <a className="landing-hero-scroll" href="#about">SCROLL TO EXPLORE</a>
      </section>

      <section className="landing-welcome" id="about">
        <div className="landing-section-label"><span>01</span> A PLACE TO BELONG</div>
        <div className="landing-welcome-copy">
          <h2>Faith grows <em>better together.</em></h2>
          <p>Welcome to RCCG Daystar Parish—a church family learning to follow Jesus, care for one another and make a difference in our community. Wherever you are on your faith journey, there is a place for you here.</p>
          <button className="landing-inline-link" onClick={onApply}>Come as you are</button>
        </div>
        <div className="landing-welcome-note">
          <span className="landing-note-mark" aria-hidden="true">✦</span>
          <strong>Faith.<br />Family.<br />Fellowship.</strong>
          <small>GROWING TOGETHER IN CHRIST</small>
        </div>
      </section>

      <section className="landing-ministries" id="ministries">
        <div className="landing-section-heading">
          <div>
            <div className="landing-section-label"><span>02</span> LIFE AT DAYSTAR</div>
            <h2>Find your place.<br /><em>Grow in your faith.</em></h2>
          </div>
          <p>There are many ways to connect, learn and serve. Take a first step and discover where you fit.</p>
        </div>
        <div className="landing-ministry-grid">
          <article className="landing-ministry-card">
            <span className="landing-ministry-number">01 / WORSHIP</span>
            <div className="landing-ministry-icon" aria-hidden="true">✧</div>
            <h3>Gather in worship</h3>
            <p>Make space for prayer, praise and the life-giving message of the Gospel.</p>
            <a href="#visit">Join us this Sunday</a>
          </article>
          <article className="landing-ministry-card">
            <span className="landing-ministry-number">02 / COMMUNITY</span>
            <div className="landing-ministry-icon" aria-hidden="true">◎</div>
            <h3>Grow in community</h3>
            <p>Build meaningful friendships and find encouragement for everyday life.</p>
            <button onClick={onApply}>Find your people</button>
          </article>
          <article className="landing-ministry-card">
            <span className="landing-ministry-number">03 / SERVICE</span>
            <div className="landing-ministry-icon" aria-hidden="true">⌁</div>
            <h3>Serve with purpose</h3>
            <p>Use your gifts to care for others and make a difference together.</p>
            <button onClick={onApply}>Explore serving</button>
          </article>
        </div>
      </section>

      <section className="landing-gallery" id="gallery">
        <div className="landing-gallery-heading">
          <div>
            <div className="landing-section-label"><span>03</span> MOMENTS & MEMORIES</div>
            <h2>Stories of faith <em>& fellowship.</em></h2>
          </div>
          <div className="landing-gallery-controls">
            <span>01 — 05</span>
            <button aria-label="Previous gallery photos" onClick={() => moveGallery(-1)}>PREV</button>
            <button aria-label="Next gallery photos" onClick={() => moveGallery(1)}>NEXT</button>
          </div>
        </div>
        <div className="landing-gallery-track" ref={galleryTrack} aria-label="Daystar photo gallery">
          {reflections.map((photo, index) => (
            <button
              className="landing-gallery-card"
              key={photo.title}
              onClick={(event) => openPhoto(photo, event)}
              aria-label={`View ${photo.title} photo details`}
            >
              <span className="landing-gallery-image-wrap">
                <img src={photoUrl(photo.image, 720)} alt={photo.imageAlt} loading="lazy" />
                <span className="landing-gallery-open" aria-hidden="true">VIEW</span>
              </span>
              <span className="landing-gallery-card-copy">
                <span className="landing-gallery-tag">{photo.category}</span>
                <strong>{photo.title}</strong>
                <span>{photo.reference}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="landing-gallery-hint">Illustrative photos <span aria-hidden="true">·</span> Select a photo to read its story <span aria-hidden="true">·</span> Swipe to explore</p>
      </section>

      <section className="landing-visit" id="visit">
        <div className="landing-visit-image">
          <img src={photoUrl('photo-1438232992991-995b7058bbb3', 1100)} alt="A church sanctuary prepared for worship" loading="lazy" />
          <span>YOU ARE WELCOME HERE</span>
        </div>
        <div className="landing-visit-copy">
          <div className="landing-section-label"><span>04</span> YOUR NEXT SUNDAY</div>
          <h2>We saved you<br /><em>a seat.</em></h2>
          <p>Come experience warm worship, a welcoming community and a message of hope. We look forward to meeting you.</p>
          <div className="landing-service-time">
            <span className="landing-time-icon" aria-hidden="true">◷</span>
            <span><small>SUNDAY CELEBRATION SERVICE</small><strong>Sunday · 8:00 AM</strong></span>
          </div>
          <button className="landing-primary-button" onClick={onApply}>Apply to join the parish</button>
          <p className="landing-visit-note">Questions? Our parish team will be happy to help when you arrive.</p>
        </div>
      </section>

      <section className="landing-final-cta">
        <span className="landing-eyebrow"><i /> THERE’S A PLACE FOR YOU <i /></span>
        <h2>Come grow with us.</h2>
        <p>Take your next step with the Daystar family.</p>
        <button className="landing-primary-button" onClick={onApply}>Apply to join the Daystar family</button>
      </section>

      <footer className="landing-footer">
        <a className="landing-footer-brand" href="#home"><img src="/logo/logo%202.png" alt="" /> DAYSTAR</a>
        <span>RCCG DAYSTAR PARISH <i /> FAITH · FAMILY · FELLOWSHIP</span>
        <small>© {new Date().getFullYear()} Daystar Parish</small>
      </footer>

      {selectedPhoto && (
        <div
          className="landing-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedPhoto(null)
          }}
        >
          <section ref={modal} className="landing-photo-modal" role="dialog" aria-modal="true" aria-labelledby="landing-photo-title">
            <button
              ref={closeButton}
              className="landing-modal-close"
              aria-label="Close photo details"
              onClick={() => setSelectedPhoto(null)}
            >×</button>
            <img className="landing-modal-image" src={photoUrl(selectedPhoto.image, 1400)} alt={selectedPhoto.imageAlt} />
            <div className="landing-modal-copy">
              <span className="landing-gallery-tag">{selectedPhoto.category} <i /> FAITH REFLECTION</span>
              <h2 id="landing-photo-title">{selectedPhoto.title}</h2>
              <p>{selectedPhoto.text}</p>
              <p className="landing-modal-description">{selectedPhoto.description}</p>
              <div className="landing-modal-scripture">
                <span>REFLECTION</span>
                <strong>{selectedPhoto.reference}</strong>
              </div>
              <div className="landing-modal-tags" aria-label="Photo tags">
                {[selectedPhoto.category, 'Church family', 'Faith & fellowship'].map((tag) => <span key={tag}>#{tag.replaceAll(' ', '')}</span>)}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
