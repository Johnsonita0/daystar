import { useEffect, useRef, useState } from 'react'
import { defaultLandingContent, removePastCulturalCarol } from '../data/landingDefaults.js'
import { parishBrand, parishSocialLinks } from '../data/parishBrand.js'
import SocialIcon from '../components/SocialIcon.jsx'
import LiveStreamEmbed from '../components/LiveStreamEmbed.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import { fetchLandingContent, submitVisitorPlan } from '../services/api.js'
import '../styles/landing-page.css'

function photoUrl(image, width = 1200) {
  if (/^https?:\/\//i.test(image) || image.startsWith('/')) return image
  return `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=85`
}

function Brand() {
  return (
    <a className="landing-brand" href="#home" onClick={(event) => {
      event.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }}>
      <img src={parishBrand.logoPath} alt="" />
      <span><strong>{parishBrand.shortName}</strong><small>{parishBrand.name.toUpperCase()}</small></span>
    </a>
  )
}

export default function LandingPage() {
  const realtimeRefresh = useAppDataRefresh(['landing_page_content'])
  const [activeReflection, setActiveReflection] = useState(0)
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [isPaused, setIsPaused] = useState(false)
  const [isPastHero, setIsPastHero] = useState(false)
  const [content, setContent] = useState(defaultLandingContent)
  const [contentError, setContentError] = useState('')
  const [contentReloadToken, setContentReloadToken] = useState(0)
  const [visitBusy, setVisitBusy] = useState(false)
  const [visitError, setVisitError] = useState('')
  const [visitNotice, setVisitNotice] = useState('')
  const header = useRef(null)
  const hero = useRef(null)
  const galleryTrack = useRef(null)
  const modal = useRef(null)
  const closeButton = useRef(null)
  const lastTrigger = useRef(null)
  const reflections = content.heroSlides

  useEffect(() => {
    const controller = new AbortController()
    setContentError('')
    fetchLandingContent({ signal: controller.signal })
      .then((publishedContent) => {
        if (publishedContent) setContent(removePastCulturalCarol(publishedContent))
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setContentError(error.message)
      })
    return () => controller.abort()
  }, [contentReloadToken, realtimeRefresh])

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
    }, 6700)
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

  async function submitVisitRequest(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setVisitBusy(true)
    setVisitError('')
    setVisitNotice('')
    try {
      await submitVisitorPlan({
        displayName: form.get('displayName'),
        email: form.get('email'),
        phone: form.get('phone'),
        preferredVisitDate: form.get('preferredVisitDate'),
        message: form.get('message'),
      })
      formElement.reset()
      setVisitNotice('Thank you. Your visit request has been sent to the parish team.')
    } catch (error) {
      setVisitError(error.message)
    } finally {
      setVisitBusy(false)
    }
  }

  const currentReflection = reflections[activeReflection]
  const localDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10)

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
          key={`backdrop-${currentReflection.image}`}
          className="landing-hero-backdrop"
          src={photoUrl(currentReflection.image, 2000)}
          alt=""
          aria-hidden="true"
          style={{ objectPosition: currentReflection.position }}
        />
        <img
          key={currentReflection.image}
          className="landing-hero-image"
          src={photoUrl(currentReflection.image, 2000)}
          alt={currentReflection.imageAlt}
          style={{ objectPosition: currentReflection.position }}
        />
        <div className="landing-hero-shade" />
        <div className="landing-hero-content">
          <div className="landing-hero-copy" key={currentReflection.title}>
            <span className="landing-eyebrow"><i /> RCCG DAYSTAR PARISH <i /></span>
            <p className="landing-hero-kicker">A MOMENT TO REFLECT</p>
            <h1>{currentReflection.title}</h1>
            <blockquote>“{currentReflection.text}”</blockquote>
            <p className="landing-hero-reference">{currentReflection.reference}</p>
          </div>
          <div className="landing-hero-actions">
            <button className="landing-primary-button" onClick={scrollToVisit}>Plan your visit</button>
            <a className="landing-text-button" href="#about">Discover Daystar</a>
            <a className="landing-text-button" href="/app/guest">Explore as guest</a>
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
                aria-label={`Show ${reflection.title}`}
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
      <LiveStreamEmbed variant="landing" />
      {contentError && (
        <div className="landing-content-warning" role="status">
          <span>Showing saved parish content because the latest update could not be loaded.</span>
          <button type="button" onClick={() => setContentReloadToken((token) => token + 1)}>Try again</button>
        </div>
      )}

      <section className="landing-welcome" id="about">
        <div className="landing-section-label">{content.about.label}</div>
        <div className="landing-welcome-copy">
          <h2>{content.about.heading}</h2>
          <p>{content.about.body}</p>
          <button className="landing-inline-link" onClick={scrollToVisit}>{content.about.cta}</button>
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
            <div className="landing-section-label">{content.ministries.label}</div>
            <h2>{content.ministries.heading}</h2>
          </div>
          <p>{content.ministries.description}</p>
        </div>
        <div className="landing-ministry-grid">
          {content.ministries.items.map((ministry, index) => (
            <article className="landing-ministry-card" key={ministry.title}>
              <span className="landing-ministry-label">{ministry.label}</span>
              <div className="landing-ministry-icon" aria-hidden="true">{['✧', '◎', '⌁'][index]}</div>
              <h3>{ministry.title}</h3>
              <p>{ministry.description}</p>
              <button onClick={scrollToVisit}>{ministry.linkLabel}</button>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-gallery" id="gallery">
        <div className="landing-gallery-heading">
          <div>
            <div className="landing-section-label">{content.gallery.label}</div>
            <h2>{content.gallery.heading}</h2>
          </div>
          <div className="landing-gallery-controls">
            <button aria-label="Previous gallery photos" onClick={() => moveGallery(-1)}>PREV</button>
            <button aria-label="Next gallery photos" onClick={() => moveGallery(1)}>NEXT</button>
          </div>
        </div>
        <div className="landing-gallery-track" ref={galleryTrack} aria-label="Daystar photo gallery">
          {content.gallery.photos.map((photo) => (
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
        <p className="landing-gallery-hint">{content.gallery.note}</p>
      </section>

      <section className="landing-visit" id="visit">
        <div className="landing-visit-image">
          <img src={photoUrl(content.visit.image, 1100)} alt={content.visit.imageAlt} loading="lazy" />
          <span>{content.visit.imageLabel}</span>
        </div>
        <div className="landing-visit-copy">
          <div className="landing-section-label">{content.visit.label}</div>
          <h2>{content.visit.heading}</h2>
          <p>{content.visit.body}</p>
          <div className="landing-service-time">
            <span className="landing-time-icon" aria-hidden="true">◷</span>
            <span><small>{content.visit.serviceLabel}</small><strong>{content.visit.serviceTime}</strong></span>
          </div>
          <form className="landing-visit-form" onSubmit={submitVisitRequest}>
            <label>
              Full name
              <input name="displayName" required minLength={2} maxLength={80} autoComplete="name" />
            </label>
            <div className="landing-visit-form-row">
              <label>
                Email address
                <input name="email" type="email" required maxLength={254} autoComplete="email" />
              </label>
              <label>
                Phone number
                <input name="phone" type="tel" required maxLength={24} autoComplete="tel" placeholder="+234…" />
                <small>Include your country code so we can reach you on WhatsApp.</small>
              </label>
            </div>
            <label>
              Preferred visit date
              <input name="preferredVisitDate" type="date" required min={localDate} />
            </label>
            <label>
              Message (optional)
              <textarea name="message" rows={3} maxLength={1000} placeholder="Anything you would like us to know?" />
            </label>
            {visitError && <p className="landing-visit-feedback is-error" role="alert">{visitError}</p>}
            {visitNotice && <p className="landing-visit-feedback is-success" role="status">{visitNotice}</p>}
            <button className="landing-primary-button" disabled={visitBusy} type="submit">
              {visitBusy ? 'Sending request…' : content.visit.cta}
            </button>
          </form>
          <p className="landing-visit-note">{content.visit.note}</p>
        </div>
      </section>

      <section className="landing-final-cta">
        <span className="landing-eyebrow"><i /> {content.finalCta.eyebrow} <i /></span>
        <h2>{content.finalCta.heading}</h2>
        <p>{content.finalCta.body}</p>
        <button className="landing-primary-button" onClick={scrollToVisit}>{content.finalCta.buttonLabel}</button>
      </section>

      <footer className="landing-footer">
        <a className="landing-footer-brand" href="#home">
          <img src={parishBrand.logoPath} alt="" />
          <span><strong>{parishBrand.shortName}</strong><small>{content.footer.brandLabel}</small></span>
        </a>
        <span>{content.footer.tagline}</span>
        {parishSocialLinks.length > 0 && (
          <nav className="landing-footer-socials" aria-label="Social media">
            {parishSocialLinks.map(({ platform, label, url, color }) => (
              url
                ? <a key={label} href={url} target="_blank" rel="noreferrer" style={{ '--social-color': color }} aria-label={label}>
                    <SocialIcon platform={platform} />
                  </a>
                : <span key={label} style={{ '--social-color': color }} aria-label={`${label} social link coming soon`}>
                    <SocialIcon platform={platform} />
                  </span>
            ))}
          </nav>
        )}
        <small>© {new Date().getFullYear()} {parishBrand.name}</small>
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
